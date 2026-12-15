const fs = require('fs');
const path = require('path');
const { initializeApp, cert, applicationDefault, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');

const isPlaceholder = (value) =>
  !value ||
  typeof value !== 'string' ||
  value.trim() === '' ||
  value.includes('your_project_id') ||
  value.includes('YOUR_PRIVATE_KEY_HERE');

function resolveServiceAccount() {
  const credsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (credsPath && !isPlaceholder(credsPath)) {
    const backendRoot = path.resolve(__dirname, '../..');
    const resolved = path.isAbsolute(credsPath)
      ? credsPath
      : fs.existsSync(path.resolve(process.cwd(), credsPath))
      ? path.resolve(process.cwd(), credsPath)
      : path.resolve(backendRoot, credsPath);
    if (fs.existsSync(resolved)) {
      return { type: 'path', value: resolved };
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (
    !isPlaceholder(projectId) &&
    !isPlaceholder(clientEmail) &&
    !isPlaceholder(rawPrivateKey)
  ) {
    const cleanedKey = rawPrivateKey
      .trim()
      .replace(/^["']|["']$/g, '')
      .replace(/\\n/g, '\n');
    return {
      type: 'env',
      value: {
        projectId: projectId.trim(),
        clientEmail: clientEmail.trim(),
        privateKey: cleanedKey,
      },
    };
  }

  return null;
}

const resolvedCredentials = resolveServiceAccount();
let adminApp = null;
let adminAuth = null;
let adminDb = null;
let isAdminConfigured = false;

if (resolvedCredentials) {
  try {
    if (getApps().length > 0) {
      adminApp = getApps()[0];
    } else if (resolvedCredentials.type === 'env') {
      adminApp = initializeApp({
        credential: cert(resolvedCredentials.value),
      });
    } else {
      adminApp = initializeApp({
        credential: applicationDefault(),
      });
    }
    adminAuth = getAuth(adminApp);
    adminDb = getFirestore(adminApp);
    isAdminConfigured = true;
  } catch (err) {
    console.error('Firebase Admin initialization error:', err.message);
  }
}

module.exports = {
  isAdminConfigured,
  adminApp,
  adminAuth,
  adminDb,
  FieldValue,
  Timestamp,
};
