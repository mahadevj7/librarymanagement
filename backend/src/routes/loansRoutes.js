const express = require('express');
const { adminDb, Timestamp } = require('../config/firebaseAdmin');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const { getLibrarySettings } = require('../services/settingsService');
const {
  getEffectiveLoanStatus,
  getOverdueDays,
  serializeFirestoreDoc,
  toDate,
} = require('../utils/libraryRules');

const router = express.Router();

// List loans (Admin gets all; Member gets own)
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const isAdmin = req.userProfile?.role === 'admin';
    const ref = isAdmin
      ? adminDb.collection('loans')
      : adminDb.collection('loans').where('userId', '==', req.user.uid);

    const snap = await ref.get();
    let loans = snap.docs.map(serializeFirestoreDoc);

    const statusFilter = req.query.status;
    if (statusFilter && statusFilter !== 'all') {
      loans = loans.filter((l) => getEffectiveLoanStatus(l) === statusFilter);
    }

    loans.sort((a, b) => new Date(b.issueDate || 0) - new Date(a.issueDate || 0));
    return res.json({ loans });
  } catch (err) {
    return next(err);
  }
});

// Issue book atomically via Firestore Transaction (Admin)
router.post('/issue', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { bookId, userId, dueDate } = req.body || {};
    if (!bookId || !userId) {
      return res.status(400).json({ error: 'bookId and userId are required.' });
    }

    const settings = await getLibrarySettings(adminDb);
    const parsedDue = dueDate
      ? toDate(dueDate)
      : new Date(Date.now() + settings.defaultLoanDays * 86400000);
    if (!parsedDue) {
      return res.status(400).json({ error: 'Invalid dueDate provided.' });
    }

    const bookRef = adminDb.collection('books').doc(bookId);
    const userRef = adminDb.collection('users').doc(userId);
    const loanRef = adminDb.collection('loans').doc();

    const createdLoan = await adminDb.runTransaction(async (tx) => {
      const [bookSnap, userSnap] = await Promise.all([tx.get(bookRef), tx.get(userRef)]);
      if (!bookSnap.exists) {
        const err = new Error('Book not found.');
        err.status = 404;
        throw err;
      }
      if (!userSnap.exists) {
        const err = new Error('Member not found.');
        err.status = 404;
        throw err;
      }

      const book = bookSnap.data();
      const user = userSnap.data();

      if (Number(book.availableCopies || 0) <= 0) {
        const err = new Error(`No available copies left for "${book.title}".`);
        err.status = 409;
        throw err;
      }
      if (user.status === 'suspended') {
        const err = new Error(`Member ${user.name} is suspended.`);
        err.status = 403;
        throw err;
      }
      if (Number(user.totalUnpaidFines || 0) > settings.maxUnpaidFinesLimit) {
        const err = new Error(
          `Member ${user.name} has unpaid fines exceeding ₹${settings.maxUnpaidFinesLimit}.`
        );
        err.status = 409;
        throw err;
      }
      if (Number(user.activeLoansCount || 0) >= settings.maxActiveLoans) {
        const err = new Error(
          `Member ${user.name} already has ${settings.maxActiveLoans} active loans.`
        );
        err.status = 409;
        throw err;
      }

      const loanPayload = {
        bookId,
        bookTitle: book.title,
        bookIsbn: book.isbn,
        userId,
        userName: user.name,
        userMemberId: user.memberId,
        issueDate: Timestamp.now(),
        dueDate: Timestamp.fromDate(parsedDue),
        returnDate: null,
        status: 'issued',
        fineAmount: 0,
        finePaid: false,
      };

      tx.set(loanRef, loanPayload);
      tx.update(bookRef, {
        availableCopies: Number(book.availableCopies) - 1,
        borrowCount: Number(book.borrowCount || 0) + 1,
      });
      tx.update(userRef, {
        activeLoansCount: Number(user.activeLoansCount || 0) + 1,
      });

      return { id: loanRef.id, ...loanPayload };
    });

    return res.status(201).json({ loan: serializeFirestoreDoc(createdLoan) });
  } catch (err) {
    return next(err);
  }
});

// Return book & compute overdue fine atomically via Firestore Transaction (Admin)
router.post('/:id/return', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const settings = await getLibrarySettings(adminDb);
    const customFineRaw = req.body?.customFineAmount;
    const hasCustomFine =
      customFineRaw !== undefined && customFineRaw !== null && customFineRaw !== '';
    const parsedCustomFine = hasCustomFine ? Number(customFineRaw) : null;
    if (hasCustomFine && (Number.isNaN(parsedCustomFine) || parsedCustomFine < 0)) {
      return res.status(400).json({ error: 'customFineAmount must be a non-negative number.' });
    }

    const loanRef = adminDb.collection('loans').doc(req.params.id);
    const returnNow = new Date();

    const outcome = await adminDb.runTransaction(async (tx) => {
      const loanSnap = await tx.get(loanRef);
      if (!loanSnap.exists) {
        const err = new Error('Loan record not found.');
        err.status = 404;
        throw err;
      }

      const loan = loanSnap.data();
      if (loan.status === 'returned') {
        const err = new Error('This loan has already been returned.');
        err.status = 409;
        throw err;
      }

      const bookRef = adminDb.collection('books').doc(loan.bookId);
      const userRef = adminDb.collection('users').doc(loan.userId);
      const [bookSnap, userSnap] = await Promise.all([tx.get(bookRef), tx.get(userRef)]);

      const overdueDays = getOverdueDays(loan.dueDate, returnNow);
      const fineAmount = hasCustomFine
        ? Math.round(parsedCustomFine)
        : overdueDays * settings.finePerDay;

      const patch = {
        status: 'returned',
        returnDate: Timestamp.fromDate(returnNow),
        fineAmount,
        finePaid: fineAmount === 0,
      };
      tx.update(loanRef, patch);

      if (bookSnap.exists) {
        const book = bookSnap.data();
        tx.update(bookRef, {
          availableCopies: Math.min(
            Number(book.totalCopies || 1),
            Number(book.availableCopies || 0) + 1
          ),
        });
      }

      if (userSnap.exists) {
        const user = userSnap.data();
        tx.update(userRef, {
          activeLoansCount: Math.max(0, Number(user.activeLoansCount || 1) - 1),
          totalUnpaidFines: Number(user.totalUnpaidFines || 0) + fineAmount,
        });
      }

      return {
        overdueDays,
        fineAmount,
        loan: serializeFirestoreDoc({ id: loanSnap.id, ...loan, ...patch }),
      };
    });

    return res.json(outcome);
  } catch (err) {
    return next(err);
  }
});

// Mark fine as paid atomically via Firestore Transaction (Admin)
router.post('/:id/pay-fine', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const loanRef = adminDb.collection('loans').doc(req.params.id);

    const updated = await adminDb.runTransaction(async (tx) => {
      const loanSnap = await tx.get(loanRef);
      if (!loanSnap.exists) {
        const err = new Error('Loan record not found.');
        err.status = 404;
        throw err;
      }

      const loan = loanSnap.data();
      if (loan.finePaid || !loan.fineAmount) {
        const err = new Error('No unpaid fine exists on this loan.');
        err.status = 400;
        throw err;
      }

      const userRef = adminDb.collection('users').doc(loan.userId);
      const userSnap = await tx.get(userRef);

      tx.update(loanRef, { finePaid: true });

      if (userSnap.exists) {
        const user = userSnap.data();
        tx.update(userRef, {
          totalUnpaidFines: Math.max(
            0,
            Number(user.totalUnpaidFines || 0) - Number(loan.fineAmount || 0)
          ),
        });
      }

      return serializeFirestoreDoc({ id: loanSnap.id, ...loan, finePaid: true });
    });

    return res.json({ loan: updated });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
