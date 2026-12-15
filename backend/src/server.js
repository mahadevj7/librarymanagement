const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const app = require('./app');
const { isAdminConfigured } = require('./config/firebaseAdmin');

const PORT = Number(process.env.PORT || 5000);

app.listen(PORT, () => {
  console.log(`Athenaeum LMS backend listening on http://localhost:${PORT}`);
  if (!isAdminConfigured) {
    console.warn(
      'Firebase Admin credentials not configured yet. Copy backend/.env.example to backend/.env to enable Firestore routes.'
    );
  }
});
