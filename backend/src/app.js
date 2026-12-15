const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { isAdminConfigured, adminDb } = require('./config/firebaseAdmin');
const { getLibrarySettings } = require('./services/settingsService');
const authRoutes = require('./routes/authRoutes');
const booksRoutes = require('./routes/booksRoutes');
const membersRoutes = require('./routes/membersRoutes');
const loansRoutes = require('./routes/loansRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

const allowedOrigin = process.env.CORS_ORIGIN || '*';
app.use(helmet());
app.use(
  cors({
    origin: allowedOrigin === '*' ? true : allowedOrigin.split(',').map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'athenaeum-lms-backend',
    firebaseAdminConfigured: isAdminConfigured,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/settings', async (req, res) => {
  const settings = await getLibrarySettings(adminDb);
  res.json({ settings });
});

app.use('/api/auth', authRoutes);
app.use('/api/books', booksRoutes);
app.use('/api/members', membersRoutes);
app.use('/api/loans', loansRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, _next) => {
  if (err?.code === 5 || String(err?.message || '').includes('5 NOT_FOUND')) {
    return res.status(503).json({
      error: 'Cloud Firestore database not initialized',
      message:
        'Open Firebase Console -> Build -> Firestore Database -> Create database for your project.',
    });
  }
  const status = err.status || 500;
  return res.status(status).json({
    error: err.message || 'Internal Server Error',
  });
});

module.exports = app;
