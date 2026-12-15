const { DEFAULT_SETTINGS } = require('../utils/libraryRules');

async function getLibrarySettings(adminDb) {
  if (!adminDb) return { ...DEFAULT_SETTINGS };
  try {
    const snap = await adminDb.collection('settings').doc('library').get();
    if (!snap.exists) {
      return { ...DEFAULT_SETTINGS };
    }
    const data = snap.data() || {};
    return {
      finePerDay:
        typeof data.finePerDay === 'number' && data.finePerDay >= 0
          ? data.finePerDay
          : DEFAULT_SETTINGS.finePerDay,
      maxActiveLoans:
        typeof data.maxActiveLoans === 'number' && data.maxActiveLoans >= 1
          ? data.maxActiveLoans
          : DEFAULT_SETTINGS.maxActiveLoans,
      maxUnpaidFinesLimit:
        typeof data.maxUnpaidFinesLimit === 'number' && data.maxUnpaidFinesLimit >= 0
          ? data.maxUnpaidFinesLimit
          : DEFAULT_SETTINGS.maxUnpaidFinesLimit,
      defaultLoanDays:
        typeof data.defaultLoanDays === 'number' && data.defaultLoanDays >= 1
          ? data.defaultLoanDays
          : DEFAULT_SETTINGS.defaultLoanDays,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

module.exports = { getLibrarySettings };
