const { isAdminConfigured, adminAuth, adminDb } = require('../config/firebaseAdmin');

function requireFirebaseAdmin(req, res, next) {
  if (!isAdminConfigured || !adminAuth || !adminDb) {
    return res.status(503).json({
      error: 'Firebase Admin SDK is not configured',
      message:
        'Provide FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY (or GOOGLE_APPLICATION_CREDENTIALS) in backend/.env.',
    });
  }
  return next();
}

async function requireAuth(req, res, next) {
  if (!isAdminConfigured || !adminAuth || !adminDb) {
    return res.status(503).json({
      error: 'Firebase Admin SDK is not configured',
      message: 'Configure Firebase Admin credentials in backend/.env to enable authenticated endpoints.',
    });
  }

  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization Bearer token.' });
  }

  const token = header.slice(7).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;

    const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
    req.userProfile = userSnap.exists ? { id: userSnap.id, ...userSnap.data() } : null;
    return next();
  } catch (err) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: err.message || 'Invalid or expired Firebase ID token.',
    });
  }
}

function requireAdmin(req, res, next) {
  const role = req.userProfile?.role || req.user?.role;
  if (role !== 'admin') {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Librarian admin privileges are required for this action.',
    });
  }
  return next();
}

module.exports = {
  requireFirebaseAdmin,
  requireAuth,
  requireAdmin,
};
