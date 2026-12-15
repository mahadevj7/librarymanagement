const express = require('express');
const { adminDb } = require('../config/firebaseAdmin');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const { serializeFirestoreDoc } = require('../utils/libraryRules');

const router = express.Router();

// List registered members (Admin)
router.get('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const snap = await adminDb.collection('users').get();
    const search = String(req.query.search || '').trim().toLowerCase();

    let members = snap.docs
      .map(serializeFirestoreDoc)
      .filter((u) => u.role !== 'admin');

    if (search) {
      members = members.filter(
        (m) =>
          (m.name || '').toLowerCase().includes(search) ||
          (m.email || '').toLowerCase().includes(search) ||
          (m.memberId || '').toLowerCase().includes(search)
      );
    }

    members.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return res.json({ members });
  } catch (err) {
    return next(err);
  }
});

// Toggle member status: active <-> suspended (Admin)
router.patch('/:uid/status', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (status !== 'active' && status !== 'suspended') {
      return res.status(400).json({ error: 'status must be "active" or "suspended".' });
    }

    const userRef = adminDb.collection('users').doc(req.params.uid);
    const snap = await userRef.get();
    if (!snap.exists) {
      return res.status(404).json({ error: 'Member not found.' });
    }

    await userRef.update({ status });
    const updated = await userRef.get();
    return res.json({ member: serializeFirestoreDoc(updated) });
  } catch (err) {
    return next(err);
  }
});

// View borrowing history for a member (Admin or the member themselves)
router.get('/:uid/loans', requireAuth, async (req, res, next) => {
  try {
    const targetUid = req.params.uid;
    const isSelf = req.user.uid === targetUid;
    const isAdmin = req.userProfile?.role === 'admin';

    if (!isSelf && !isAdmin) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const loansSnap = await adminDb
      .collection('loans')
      .where('userId', '==', targetUid)
      .get();

    const loans = loansSnap.docs
      .map(serializeFirestoreDoc)
      .sort((a, b) => new Date(b.issueDate || 0) - new Date(a.issueDate || 0));

    return res.json({ loans });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
