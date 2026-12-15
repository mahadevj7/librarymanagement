const express = require('express');
const { adminDb, FieldValue } = require('../config/firebaseAdmin');
const {
  requireFirebaseAdmin,
  requireAuth,
  requireAdmin,
} = require('../middleware/authMiddleware');
const { serializeFirestoreDoc } = require('../utils/libraryRules');

const router = express.Router();

// Public catalog search & filtering
router.get('/', requireFirebaseAdmin, async (req, res, next) => {
  try {
    const snapshot = await adminDb.collection('books').get();
    let books = snapshot.docs.map(serializeFirestoreDoc);

    const search = String(req.query.search || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const availableOnly = req.query.availableOnly === 'true';

    if (search) {
      books = books.filter(
        (b) =>
          (b.title || '').toLowerCase().includes(search) ||
          (b.author || '').toLowerCase().includes(search) ||
          (b.isbn || '').toLowerCase().includes(search)
      );
    }

    if (category && category !== 'all') {
      books = books.filter((b) => b.category === category);
    }

    if (availableOnly) {
      books = books.filter((b) => Number(b.availableCopies || 0) > 0);
    }

    books.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return res.json({ books });
  } catch (err) {
    return next(err);
  }
});

// Create book (Admin)
router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { title, author, isbn, category, publishedYear, totalCopies } = req.body || {};
    if (!title || !author || !isbn || !category) {
      return res.status(400).json({
        error: 'title, author, isbn, and category are required.',
      });
    }

    const parsedCopies = Math.max(1, Number.parseInt(totalCopies, 10) || 1);
    const parsedYear = Number.parseInt(publishedYear, 10) || new Date().getFullYear();

    const docRef = await adminDb.collection('books').add({
      title: String(title).trim(),
      author: String(author).trim(),
      isbn: String(isbn).trim(),
      category: String(category).trim(),
      publishedYear: parsedYear,
      totalCopies: parsedCopies,
      availableCopies: parsedCopies,
      borrowCount: 0,
      createdAt: FieldValue.serverTimestamp(),
    });

    const created = await docRef.get();
    return res.status(201).json({ book: serializeFirestoreDoc(created) });
  } catch (err) {
    return next(err);
  }
});

// Update book safely inside transaction (Admin)
router.put('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const bookRef = adminDb.collection('books').doc(req.params.id);
    const { title, author, isbn, category, publishedYear, totalCopies } = req.body || {};

    const updated = await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(bookRef);
      if (!snap.exists) {
        const err = new Error('Book not found.');
        err.status = 404;
        throw err;
      }

      const current = snap.data();
      const issuedCopies = Number(current.totalCopies) - Number(current.availableCopies);
      const nextTotal =
        totalCopies !== undefined
          ? Math.max(1, Number.parseInt(totalCopies, 10) || 1)
          : Number(current.totalCopies);

      if (nextTotal < issuedCopies) {
        const err = new Error(
          `Cannot reduce totalCopies below ${issuedCopies} because ${issuedCopies} copy/copies are currently issued.`
        );
        err.status = 400;
        throw err;
      }

      const patch = {
        title: title !== undefined ? String(title).trim() : current.title,
        author: author !== undefined ? String(author).trim() : current.author,
        isbn: isbn !== undefined ? String(isbn).trim() : current.isbn,
        category: category !== undefined ? String(category).trim() : current.category,
        publishedYear:
          publishedYear !== undefined
            ? Number.parseInt(publishedYear, 10) || current.publishedYear
            : current.publishedYear,
        totalCopies: nextTotal,
        availableCopies: nextTotal - issuedCopies,
      };

      tx.update(bookRef, patch);
      return { id: snap.id, ...current, ...patch };
    });

    return res.json({ book: serializeFirestoreDoc(updated) });
  } catch (err) {
    return next(err);
  }
});

// Delete book only when no copies are currently issued (Admin)
router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const bookRef = adminDb.collection('books').doc(req.params.id);

    await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(bookRef);
      if (!snap.exists) {
        const err = new Error('Book not found.');
        err.status = 404;
        throw err;
      }
      const book = snap.data();
      if (Number(book.availableCopies) < Number(book.totalCopies)) {
        const issued = Number(book.totalCopies) - Number(book.availableCopies);
        const err = new Error(
          `Cannot delete "${book.title}" while ${issued} copy/copies are currently issued.`
        );
        err.status = 409;
        throw err;
      }
      tx.delete(bookRef);
    });

    return res.json({ message: 'Book deleted successfully.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
