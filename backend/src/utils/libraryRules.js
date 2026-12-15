const FINE_PER_DAY = 10; // Default ₹10 per day overdue
const MAX_ACTIVE_LOANS = 3;
const MAX_UNPAID_FINES_LIMIT = 100; // Default ₹100
const DEFAULT_LOAN_DAYS = 14;

const DEFAULT_SETTINGS = {
  finePerDay: FINE_PER_DAY,
  maxActiveLoans: MAX_ACTIVE_LOANS,
  maxUnpaidFinesLimit: MAX_UNPAID_FINES_LIMIT,
  defaultLoanDays: DEFAULT_LOAN_DAYS,
};

const BOOK_CATEGORIES = [
  'Computer Science',
  'Literature',
  'History',
  'Philosophy',
  'Science',
  'Economics',
  'Design',
  'Mathematics',
];

function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value?.toDate === 'function') return value.toDate();
  if (typeof value === 'number' || typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'object' && typeof value._seconds === 'number') {
    return new Date(value._seconds * 1000);
  }
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  return null;
}

function getOverdueDays(dueDateValue, referenceDateValue = new Date()) {
  const due = toDate(dueDateValue);
  const ref = toDate(referenceDateValue);
  if (!due || !ref) return 0;
  const diffMs = ref.getTime() - due.getTime();
  if (diffMs <= 0) return 0;
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

function getEffectiveLoanStatus(loan, now = new Date()) {
  if (!loan) return 'issued';
  if (loan.status === 'returned') return 'returned';
  return getOverdueDays(loan.dueDate, now) > 0 ? 'overdue' : 'issued';
}

function getAccruedFine(loan, now = new Date(), finePerDay = FINE_PER_DAY) {
  if (!loan) return 0;
  if (loan.status === 'returned') return Number(loan.fineAmount || 0);
  return getOverdueDays(loan.dueDate, now) * Number(finePerDay ?? FINE_PER_DAY);
}

function generateMemberId(role = 'member') {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  if (role === 'admin') {
    return `LIB-ADM-${suffix}`;
  }
  return `LIB-${year}-${suffix}`;
}

function checkMemberEligibility(member, settings = DEFAULT_SETTINGS) {
  const maxLoans = Number(settings?.maxActiveLoans ?? MAX_ACTIVE_LOANS);
  const maxFines = Number(settings?.maxUnpaidFinesLimit ?? MAX_UNPAID_FINES_LIMIT);
  const reasons = [];
  if (!member) {
    return { eligible: false, reasons: ['Member account not found.'] };
  }
  if (member.status === 'suspended') {
    reasons.push('Member account is suspended.');
  }
  if (Number(member.totalUnpaidFines || 0) > maxFines) {
    reasons.push(
      `Unpaid fines (₹${member.totalUnpaidFines}) exceed the ₹${maxFines} limit.`
    );
  }
  if (Number(member.activeLoansCount || 0) >= maxLoans) {
    reasons.push(`Member has reached the maximum of ${maxLoans} active loans.`);
  }
  return { eligible: reasons.length === 0, reasons };
}

function serializeFirestoreDoc(docSnapOrObj) {
  const data =
    typeof docSnapOrObj.data === 'function'
      ? { id: docSnapOrObj.id, ...docSnapOrObj.data() }
      : { ...docSnapOrObj };

  for (const key of Object.keys(data)) {
    const val = data[key];
    if (val && typeof val.toDate === 'function') {
      data[key] = val.toDate().toISOString();
    }
  }
  return data;
}

module.exports = {
  FINE_PER_DAY,
  MAX_ACTIVE_LOANS,
  MAX_UNPAID_FINES_LIMIT,
  DEFAULT_LOAN_DAYS,
  DEFAULT_SETTINGS,
  BOOK_CATEGORIES,
  toDate,
  getOverdueDays,
  getEffectiveLoanStatus,
  getAccruedFine,
  generateMemberId,
  checkMemberEligibility,
  serializeFirestoreDoc,
};
