export const FINE_PER_DAY = 10; // Default ₹10 per day overdue
export const MAX_ACTIVE_LOANS = 3;
export const MAX_UNPAID_FINES_LIMIT = 100; // Default ₹100
export const DEFAULT_LOAN_DAYS = 14;

export const DEFAULT_SETTINGS = {
  finePerDay: FINE_PER_DAY,
  maxActiveLoans: MAX_ACTIVE_LOANS,
  maxUnpaidFinesLimit: MAX_UNPAID_FINES_LIMIT,
  defaultLoanDays: DEFAULT_LOAN_DAYS,
};

export const BOOK_CATEGORIES = [
  'Computer Science',
  'Literature',
  'History',
  'Philosophy',
  'Science',
  'Economics',
  'Design',
  'Mathematics',
];

export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value?.toDate === 'function') return value.toDate();
  if (typeof value === 'number' || typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  return null;
}

export function formatDate(value) {
  const date = toDate(value);
  if (!date) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

/**
 * Returns whole calendar-like days overdue (at least 1 if strictly past dueDate).
 */
export function getOverdueDays(dueDateValue, referenceDateValue = new Date()) {
  const due = toDate(dueDateValue);
  const ref = toDate(referenceDateValue);
  if (!due || !ref) return 0;

  const diffMs = ref.getTime() - due.getTime();
  if (diffMs <= 0) return 0;
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

/**
 * Days remaining until dueDate (negative when overdue).
 */
export function getDaysRemaining(dueDateValue, referenceDateValue = new Date()) {
  const due = toDate(dueDateValue);
  const ref = toDate(referenceDateValue);
  if (!due || !ref) return 0;

  const startOfDue = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const startOfRef = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  return Math.round((startOfDue - startOfRef) / (1000 * 60 * 60 * 24));
}

export function getEffectiveLoanStatus(loan, now = new Date()) {
  if (!loan) return 'issued';
  if (loan.status === 'returned') return 'returned';
  const overdueDays = getOverdueDays(loan.dueDate, now);
  return overdueDays > 0 ? 'overdue' : 'issued';
}

export function getAccruedFine(loan, now = new Date(), finePerDay = FINE_PER_DAY) {
  if (!loan) return 0;
  if (loan.status === 'returned') return Number(loan.fineAmount || 0);
  const days = getOverdueDays(loan.dueDate, now);
  return days * Number(finePerDay ?? FINE_PER_DAY);
}

export function generateMemberId() {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `LIB-${year}-${suffix}`;
}

export function checkMemberEligibility(member, settings = DEFAULT_SETTINGS) {
  if (!member) {
    return { eligible: false, reasons: ['No member selected.'] };
  }
  const maxLoans = Number(settings?.maxActiveLoans ?? MAX_ACTIVE_LOANS);
  const maxFines = Number(settings?.maxUnpaidFinesLimit ?? MAX_UNPAID_FINES_LIMIT);
  const reasons = [];
  if (member.status === 'suspended') {
    reasons.push('Member account is currently suspended.');
  }
  if (Number(member.totalUnpaidFines || 0) > maxFines) {
    reasons.push(
      `Unpaid fines (${formatCurrency(member.totalUnpaidFines)}) exceed the ${formatCurrency(maxFines)} limit.`
    );
  }
  if (Number(member.activeLoansCount || 0) >= maxLoans) {
    reasons.push(`Member already has ${maxLoans} active loans (maximum reached).`);
  }
  return {
    eligible: reasons.length === 0,
    reasons,
  };
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportReportCSV({ books = [], loans = [], users = [] }) {
  const now = new Date();
  const lines = [];

  lines.push('ATHENAEUM LIBRARY MANAGEMENT SYSTEM — REPORT');
  lines.push(`Generated At,${escapeCsvCell(now.toISOString())}`);
  lines.push('');

  const totalTitles = books.length;
  const totalCopies = books.reduce((s, b) => s + Number(b.totalCopies || 0), 0);
  const availableCopies = books.reduce((s, b) => s + Number(b.availableCopies || 0), 0);
  const activeLoans = loans.filter((l) => l.status !== 'returned');
  const overdueLoans = activeLoans.filter((l) => getOverdueDays(l.dueDate, now) > 0);
  const unpaidFines = loans
    .filter((l) => !l.finePaid && l.fineAmount > 0)
    .reduce((s, l) => s + Number(l.fineAmount || 0), 0);
  const collectedFines = loans
    .filter((l) => l.finePaid && l.fineAmount > 0)
    .reduce((s, l) => s + Number(l.fineAmount || 0), 0);

  lines.push('SUMMARY METRICS');
  lines.push('Metric,Value');
  lines.push(`Total Book Titles,${totalTitles}`);
  lines.push(`Total Physical Copies,${totalCopies}`);
  lines.push(`Available Copies,${availableCopies}`);
  lines.push(`Active Loans,${activeLoans.length}`);
  lines.push(`Overdue Books,${overdueLoans.length}`);
  lines.push(`Registered Members,${users.filter((u) => u.role !== 'admin').length}`);
  lines.push(`Unpaid Fines (INR),${unpaidFines}`);
  lines.push(`Collected Fines (INR),${collectedFines}`);
  lines.push('');

  lines.push('MOST BORROWED BOOKS');
  lines.push('Rank,Title,Author,ISBN,Category,Total Copies,Available Copies,Borrow Count');
  const sortedBooks = [...books].sort((a, b) => (b.borrowCount || 0) - (a.borrowCount || 0));
  sortedBooks.forEach((b, idx) => {
    lines.push(
      [
        idx + 1,
        b.title,
        b.author,
        b.isbn,
        b.category,
        b.totalCopies,
        b.availableCopies,
        b.borrowCount || 0,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  });
  lines.push('');

  lines.push('CIRCULATION & OVERDUE LOANS');
  lines.push(
    'Loan ID,Book Title,ISBN,Member Name,Member ID,Issue Date,Due Date,Return Date,Status,Days Overdue,Fine Amount (INR),Fine Paid'
  );
  loans.forEach((l) => {
    const status = getEffectiveLoanStatus(l, now);
    const daysOverdue =
      l.status === 'returned'
        ? l.fineAmount > 0
          ? Math.round(l.fineAmount / FINE_PER_DAY)
          : 0
        : getOverdueDays(l.dueDate, now);
    const fine = getAccruedFine(l, now);
    lines.push(
      [
        l.id,
        l.bookTitle,
        l.bookIsbn,
        l.userName,
        l.userMemberId,
        formatDate(l.issueDate),
        formatDate(l.dueDate),
        l.returnDate ? formatDate(l.returnDate) : '',
        status,
        daysOverdue,
        fine,
        l.finePaid ? 'Yes' : 'No',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  });

  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `athenaeum-library-report-${now.toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
