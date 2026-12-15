const express = require('express');
const { adminAuth, adminDb, FieldValue } = require('../config/firebaseAdmin');
const { requireAuth } = require('../middleware/authMiddleware');
const { generateMemberId, serializeFirestoreDoc } = require('../utils/libraryRules');

const router = express.Router();

// Get current authenticated user's profile
router.get('/me', requireAuth, (req, res) => {
  if (!req.userProfile) {
    return res.status(404).json({ error: 'User profile document not found.' });
  }
  return res.json({ user: serializeFirestoreDoc(req.userProfile) });
});

// Initialize or fetch users/{uid} document after Firebase signup
router.post('/register-profile', requireAuth, async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const userRef = adminDb.collection('users').doc(uid);
    const existing = await userRef.get();

    if (existing.exists) {
      return res.json({
        created: false,
        user: serializeFirestoreDoc(existing),
      });
    }

    const name =
      (typeof req.body?.name === 'string' && req.body.name.trim()) ||
      req.user.name ||
      (req.user.email ? req.user.email.split('@')[0] : 'Library Member');

    const profile = {
      uid,
      name,
      email: (req.user.email || req.body?.email || '').toLowerCase(),
      memberId: generateMemberId(),
      role: 'member',
      status: 'active',
      activeLoansCount: 0,
      totalUnpaidFines: 0,
      createdAt: FieldValue.serverTimestamp(),
    };

    await userRef.set(profile);
    const createdSnap = await userRef.get();
    return res.status(201).json({
      created: true,
      user: serializeFirestoreDoc(createdSnap),
    });
  } catch (err) {
    return next(err);
  }
});

// Promote a user to admin via ADMIN_BOOTSTRAP_SECRET or by an existing admin
router.post('/promote-admin', requireAuth, async (req, res, next) => {
  try {
    const bootstrapSecret = process.env.ADMIN_BOOTSTRAP_SECRET;
    const providedSecret = req.body?.secret || req.headers['x-admin-secret'];
    const isExistingAdmin = req.userProfile?.role === 'admin';
    const hasValidSecret =
      Boolean(bootstrapSecret) &&
      bootstrapSecret !== 'change_this_to_a_strong_secret' &&
      providedSecret === bootstrapSecret;

    if (!isExistingAdmin && !hasValidSecret) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Provide a valid ADMIN_BOOTSTRAP_SECRET or sign in as an existing admin.',
      });
    }

    const targetUid = req.body?.uid || req.user.uid;
    const targetRef = adminDb.collection('users').doc(targetUid);
    const targetSnap = await targetRef.get();

    if (!targetSnap.exists) {
      return res.status(404).json({ error: 'Target user profile does not exist.' });
    }

    await Promise.all([
      targetRef.update({ role: 'admin' }),
      adminAuth.setCustomUserClaims(targetUid, { role: 'admin' }),
    ]);

    const updated = await targetRef.get();
    return res.json({
      message: 'User promoted to librarian admin.',
      user: serializeFirestoreDoc(updated),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
