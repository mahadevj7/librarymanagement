const express = require('express');
const { adminDb, FieldValue, Timestamp } = require('../config/firebaseAdmin');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const { getLibrarySettings } = require('../services/settingsService');
const {
  SAMPLE_BOOKS,
  SAMPLE_LOANS,
  SAMPLE_MEMBERS,
} = require('../data/sampleLibraryData');
const {
  getAccruedFine,
  getEffectiveLoanStatus,
  getOverdueDays,
  serializeFirestoreDoc,
  toDate,
} = require('../utils/libraryRules');

const router = express.Router();

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// Seed 10 realistic books + sample members & loans (Admin)
router.post('/seed', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const [booksSnap, usersSnap, loansSnap] = await Promise.all([
      adminDb.collection('books').get(),
      adminDb.collection('users').get(),
      adminDb.collection('loans').get(),
    ]);

    const existingIsbns = new Set(booksSnap.docs.map((d) => d.data().isbn));
    const existingUids = new Set(usersSnap.docs.map((d) => d.id));
    const existingLoanIds = new Set(loansSnap.docs.map((d) => d.id));

    const batch = adminDb.batch();
    let booksAdded = 0;
    let loansAdded = 0;

    for (const book of SAMPLE_BOOKS) {
      if (!existingIsbns.has(book.isbn)) {
        batch.set(adminDb.collection('books').doc(book.id), {
          title: book.title,
          author: book.author,
          isbn: book.isbn,
          category: book.category,
          publishedYear: book.publishedYear,
          totalCopies: book.totalCopies,
          availableCopies: book.availableCopies,
          borrowCount: book.borrowCount,
          createdAt: Timestamp.fromDate(book.createdAt),
        });
        booksAdded += 1;
      }
    }

    for (const member of SAMPLE_MEMBERS) {
      if (!existingUids.has(member.uid)) {
        batch.set(adminDb.collection('users').doc(member.uid), {
          uid: member.uid,
          name: member.name,
          email: member.email,
          memberId: member.memberId,
          role: member.role,
          status: member.status,
          activeLoansCount: member.activeLoansCount,
          totalUnpaidFines: member.totalUnpaidFines,
          createdAt: Timestamp.fromDate(member.createdAt),
        });
      }
    }

    for (const loan of SAMPLE_LOANS) {
      if (!existingLoanIds.has(loan.id)) {
        batch.set(adminDb.collection('loans').doc(loan.id), {
          bookId: loan.bookId,
          bookTitle: loan.bookTitle,
          bookIsbn: loan.bookIsbn,
          userId: loan.userId,
          userName: loan.userName,
          userMemberId: loan.userMemberId,
          issueDate: Timestamp.fromDate(loan.issueDate),
          dueDate: Timestamp.fromDate(loan.dueDate),
          returnDate: loan.returnDate ? Timestamp.fromDate(loan.returnDate) : null,
          status: loan.status,
          fineAmount: loan.fineAmount,
          finePaid: loan.finePaid,
        });
        loansAdded += 1;
      }
    }

    if (booksAdded > 0 || loansAdded > 0) {
      await batch.commit();
    }

    return res.json({ booksAdded, loansAdded });
  } catch (err) {
    return next(err);
  }
});

// Sync active 'issued' loans past dueDate -> 'overdue' (Admin)
router.post('/sync-overdue', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const snap = await adminDb
      .collection('loans')
      .where('status', '==', 'issued')
      .get();

    const now = new Date();
    const batch = adminDb.batch();
    let updatedCount = 0;

    snap.docs.forEach((docSnap) => {
      const loan = docSnap.data();
      if (getOverdueDays(loan.dueDate, now) > 0) {
        batch.update(docSnap.ref, { status: 'overdue' });
        updatedCount += 1;
      }
    });

    if (updatedCount > 0) {
      await batch.commit();
    }

    return res.json({ updatedCount });
  } catch (err) {
    return next(err);
  }
});

// Get & update library fine/loan policy settings (Admin)
router.get('/settings', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const settings = await getLibrarySettings(adminDb);
    return res.json({ settings });
  } catch (err) {
    return next(err);
  }
});

router.put('/settings', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const current = await getLibrarySettings(adminDb);
    const finePerDay =
      req.body?.finePerDay !== undefined ? Number(req.body.finePerDay) : current.finePerDay;
    const maxActiveLoans =
      req.body?.maxActiveLoans !== undefined
        ? Number.parseInt(req.body.maxActiveLoans, 10)
        : current.maxActiveLoans;
    const maxUnpaidFinesLimit =
      req.body?.maxUnpaidFinesLimit !== undefined
        ? Number(req.body.maxUnpaidFinesLimit)
        : current.maxUnpaidFinesLimit;
    const defaultLoanDays =
      req.body?.defaultLoanDays !== undefined
        ? Number.parseInt(req.body.defaultLoanDays, 10)
        : current.defaultLoanDays;

    if (Number.isNaN(finePerDay) || finePerDay < 0) {
      return res.status(400).json({ error: 'finePerDay must be 0 or greater.' });
    }
    if (Number.isNaN(maxActiveLoans) || maxActiveLoans < 1 || maxActiveLoans > 20) {
      return res.status(400).json({ error: 'maxActiveLoans must be between 1 and 20.' });
    }
    if (Number.isNaN(maxUnpaidFinesLimit) || maxUnpaidFinesLimit < 0) {
      return res.status(400).json({ error: 'maxUnpaidFinesLimit must be 0 or greater.' });
    }
    if (Number.isNaN(defaultLoanDays) || defaultLoanDays < 1 || defaultLoanDays > 180) {
      return res.status(400).json({ error: 'defaultLoanDays must be between 1 and 180.' });
    }

    const updated = {
      finePerDay,
      maxActiveLoans,
      maxUnpaidFinesLimit,
      defaultLoanDays,
      updatedAt: FieldValue.serverTimestamp(),
    };

    await adminDb.collection('settings').doc('library').set(updated, { merge: true });
    return res.json({
      settings: { finePerDay, maxActiveLoans, maxUnpaidFinesLimit, defaultLoanDays },
    });
  } catch (err) {
    return next(err);
  }
});

// Analytics KPIs, most borrowed books, and overdue loans (Admin)
router.get('/analytics', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const [booksSnap, usersSnap, loansSnap, settings] = await Promise.all([
      adminDb.collection('books').get(),
      adminDb.collection('users').get(),
      adminDb.collection('loans').get(),
      getLibrarySettings(adminDb),
    ]);

    const now = new Date();
    const books = booksSnap.docs.map(serializeFirestoreDoc);
    const users = usersSnap.docs.map(serializeFirestoreDoc);
    const loans = loansSnap.docs.map(serializeFirestoreDoc);

    const activeLoans = loans.filter((l) => l.status !== 'returned');
    const overdueLoans = activeLoans
      .filter((l) => getOverdueDays(l.dueDate, now) > 0)
      .map((l) => ({
        ...l,
        daysOverdue: getOverdueDays(l.dueDate, now),
        accruedFine: getAccruedFine(l, now, settings.finePerDay),
      }));

    const unpaidReturnedFines = loans
      .filter((l) => l.status === 'returned' && !l.finePaid && Number(l.fineAmount || 0) > 0)
      .reduce((s, l) => s + Number(l.fineAmount || 0), 0);

    const accruingOverdueFines = overdueLoans.reduce(
      (s, l) => s + Number(l.accruedFine || 0),
      0
    );

    const collectedFines = loans
      .filter((l) => l.finePaid && Number(l.fineAmount || 0) > 0)
      .reduce((s, l) => s + Number(l.fineAmount || 0), 0);

    const mostBorrowedBooks = [...books]
      .sort((a, b) => Number(b.borrowCount || 0) - Number(a.borrowCount || 0))
      .slice(0, 10);

    return res.json({
      kpis: {
        totalBooks: books.length,
        totalCopies: books.reduce((s, b) => s + Number(b.totalCopies || 0), 0),
        availableCopies: books.reduce((s, b) => s + Number(b.availableCopies || 0), 0),
        activeLoans: activeLoans.length,
        overdueBooks: overdueLoans.length,
        registeredMembers: users.filter((u) => u.role !== 'admin').length,
        unpaidFines: unpaidReturnedFines + accruingOverdueFines,
        collectedFines,
      },
      mostBorrowedBooks,
      overdueLoans,
    });
  } catch (err) {
    return next(err);
  }
});

// Download CSV report (Admin)
router.get('/report.csv', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const [booksSnap, loansSnap, settings] = await Promise.all([
      adminDb.collection('books').get(),
      adminDb.collection('loans').get(),
      getLibrarySettings(adminDb),
    ]);

    const now = new Date();
    const books = booksSnap.docs.map(serializeFirestoreDoc);
    const loans = loansSnap.docs.map(serializeFirestoreDoc);

    const lines = [];
    lines.push('ATHENAEUM LIBRARY REPORT');
    lines.push(`Generated At,${escapeCsvCell(now.toISOString())}`);
    lines.push('');
    lines.push('MOST BORROWED BOOKS');
    lines.push('Rank,Title,Author,ISBN,Category,Total Copies,Available Copies,Borrow Count');
    [...books]
      .sort((a, b) => Number(b.borrowCount || 0) - Number(a.borrowCount || 0))
      .forEach((b, idx) => {
        lines.push(
          [
            idx + 1,
            b.title,
            b.author,
            b.isbn,
            b.category,
            b.totalCopies,
            b.availableCopies,
            b.borrowCount || 0,
          ]
            .map(escapeCsvCell)
            .join(',')
        );
      });

    lines.push('');
    lines.push('LOAN LEDGER');
    lines.push('Loan ID,Book Title,ISBN,Member Name,Member ID,Issue Date,Due Date,Return Date,Status,Days Overdue,Fine (INR),Fine Paid');
    loans.forEach((l) => {
      const status = getEffectiveLoanStatus(l, now);
      const daysOverdue =
        l.status === 'returned'
          ? l.fineAmount > 0 && settings.finePerDay > 0
            ? Math.round(l.fineAmount / settings.finePerDay)
            : 0
          : getOverdueDays(l.dueDate, now);
      const fine = getAccruedFine(l, now, settings.finePerDay);
      const fmt = (v) => {
        const d = toDate(v);
        return d ? d.toISOString().slice(0, 10) : '';
      };
      lines.push(
        [
          l.id,
          l.bookTitle,
          l.bookIsbn,
          l.userName,
          l.userMemberId,
          fmt(l.issueDate),
          fmt(l.dueDate),
          fmt(l.returnDate),
          status,
          daysOverdue,
          fine,
          l.finePaid ? 'Yes' : 'No',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="athenaeum-report-${now.toISOString().slice(0, 10)}.csv"`
    );
    return res.send(lines.join('\r\n'));
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
