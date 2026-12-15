const express = require('express');
const { adminAuth, adminDb, FieldValue } = require('../config/firebaseAdmin');
const { requireFirebaseAdmin, requireAuth } = require('../middleware/authMiddleware');
const { generateMemberId, serializeFirestoreDoc } = require('../utils/libraryRules');

const router = express.Router();

function isValidAdminSecret(providedSecret) {
  const bootstrapSecret = process.env.ADMIN_BOOTSTRAP_SECRET;
  return (
    Boolean(bootstrapSecret) &&
    bootstrapSecret !== 'change_this_to_a_strong_secret' &&
    typeof providedSecret === 'string' &&
    providedSecret.length > 0 &&
    providedSecret === bootstrapSecret
  );
}

// Get current authenticated user's profile
router.get('/me', requireAuth, (req, res) => {
  if (!req.userProfile) {
    return res.status(404).json({ error: 'User profile document not found.' });
  }
  return res.json({ user: serializeFirestoreDoc(req.userProfile) });
});

// Update current authenticated user's own profile (name)
router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    if (!req.userProfile) {
      return res.status(404).json({ error: 'User profile document not found.' });
    }
    const nextName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (nextName.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }

    const userRef = adminDb.collection('users').doc(req.user.uid);
    await userRef.update({ name: nextName });
    const updated = await userRef.get();
    return res.json({ user: serializeFirestoreDoc(updated) });
  } catch (err) {
    return next(err);
  }
});

// Pre-validate admin bootstrap secret before creating Firebase Auth account
router.post('/verify-admin-secret', requireFirebaseAdmin, (req, res) => {
  if (!isValidAdminSecret(req.body?.secret)) {
    return res.status(403).json({
      error: 'Invalid admin secret key',
      message: 'The Admin Secret Key does not match ADMIN_BOOTSTRAP_SECRET in backend/.env.',
    });
  }
  return res.json({ valid: true });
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

    const requestedRole = req.body?.role === 'admin' ? 'admin' : 'member';
    if (requestedRole === 'admin' && !isValidAdminSecret(req.body?.adminSecret)) {
      return res.status(403).json({
        error: 'Invalid admin secret key',
        message: 'A valid ADMIN_BOOTSTRAP_SECRET is required to register an Admin account.',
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
      memberId: generateMemberId(requestedRole),
      role: requestedRole,
      status: 'active',
      activeLoansCount: 0,
      totalUnpaidFines: 0,
      createdAt: FieldValue.serverTimestamp(),
    };

    await userRef.set(profile);
    if (requestedRole === 'admin') {
      await adminAuth.setCustomUserClaims(uid, { role: 'admin' });
    }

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
    const providedSecret = req.body?.secret || req.headers['x-admin-secret'];
    const isExistingAdmin = req.userProfile?.role === 'admin';

    if (!isExistingAdmin && !isValidAdminSecret(providedSecret)) {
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
