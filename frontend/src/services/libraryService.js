import { apiDownloadCsv, apiRequest } from './apiClient';

// Health & Auth
export function fetchHealth() {
  return apiRequest('/api/health', { authRequired: false });
}

export function fetchMe() {
  return apiRequest('/api/auth/me');
}

export function updateMyProfile({ name }) {
  return apiRequest('/api/auth/me', {
    method: 'PATCH',
    body: { name },
  });
}

export function verifyAdminSecret(secret) {
  return apiRequest('/api/auth/verify-admin-secret', {
    method: 'POST',
    body: { secret },
    authRequired: false,
  });
}

export function registerProfile({ name, email, role = 'member', adminSecret }) {
  return apiRequest('/api/auth/register-profile', {
    method: 'POST',
    body: { name, email, role, adminSecret },
  });
}

export function promoteToAdmin({ secret, uid } = {}) {
  return apiRequest('/api/auth/promote-admin', {
    method: 'POST',
    body: { secret, uid },
  });
}

// Catalog / Books
export async function fetchBooks({ search = '', category = 'all', availableOnly = false } = {}) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (category && category !== 'all') params.set('category', category);
  if (availableOnly) params.set('availableOnly', 'true');
  const qs = params.toString();
  const data = await apiRequest(`/api/books${qs ? `?${qs}` : ''}`, { authRequired: false });
  return data.books || [];
}

export async function createBook(payload) {
  const data = await apiRequest('/api/books', {
    method: 'POST',
    body: payload,
  });
  return data.book;
}

export async function updateBook(bookId, payload) {
  const data = await apiRequest(`/api/books/${bookId}`, {
    method: 'PUT',
    body: payload,
  });
  return data.book;
}

export function deleteBook(bookId) {
  return apiRequest(`/api/books/${bookId}`, {
    method: 'DELETE',
  });
}

// Members
export async function fetchMembers(search = '') {
  const qs = search ? `?search=${encodeURIComponent(search)}` : '';
  const data = await apiRequest(`/api/members${qs}`);
  return data.members || [];
}

export async function toggleMemberStatus(uid, status) {
  const data = await apiRequest(`/api/members/${uid}/status`, {
    method: 'PATCH',
    body: { status },
  });
  return data.member;
}

export async function fetchMemberLoans(uid) {
  const data = await apiRequest(`/api/members/${uid}/loans`);
  return data.loans || [];
}

// Circulation / Loans
export async function fetchLoans(status = 'all') {
  const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
  const data = await apiRequest(`/api/loans${qs}`);
  return data.loans || [];
}

export async function issueBook({ bookId, userId, dueDate }) {
  const data = await apiRequest('/api/loans/issue', {
    method: 'POST',
    body: {
      bookId,
      userId,
      dueDate: dueDate instanceof Date ? dueDate.toISOString() : dueDate,
    },
  });
  return data.loan;
}

export function returnBook({ loanId, customFineAmount }) {
  return apiRequest(`/api/loans/${loanId}/return`, {
    method: 'POST',
    body:
      customFineAmount !== undefined && customFineAmount !== null && customFineAmount !== ''
        ? { customFineAmount: Number(customFineAmount) }
        : undefined,
  });
}

export async function markFinePaid({ loanId }) {
  const data = await apiRequest(`/api/loans/${loanId}/pay-fine`, {
    method: 'POST',
  });
  return data.loan;
}

// Admin Seeding, Analytics & CSV Export
export function loadSampleLibraryData() {
  return apiRequest('/api/admin/seed', {
    method: 'POST',
  });
}

export function syncOverdueLoans() {
  return apiRequest('/api/admin/sync-overdue', {
    method: 'POST',
  });
}

export function fetchAnalytics() {
  return apiRequest('/api/admin/analytics');
}

export async function fetchLibrarySettings() {
  const data = await apiRequest('/api/settings', { authRequired: false });
  return data.settings;
}

export async function updateLibrarySettings(payload) {
  const data = await apiRequest('/api/admin/settings', {
    method: 'PUT',
    body: payload,
  });
  return data.settings;
}

export function downloadReportCsv() {
  const dateStr = new Date().toISOString().slice(0, 10);
  return apiDownloadCsv('/api/admin/report.csv', `athenaeum-report-${dateStr}.csv`);
}
