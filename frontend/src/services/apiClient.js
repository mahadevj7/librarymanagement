import { auth } from '../firebase';

const defaultBaseUrl = import.meta.env.DEV ? 'http://localhost:5000' : '';

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL || defaultBaseUrl).replace(/\/$/, '');

async function getAuthHeaders(requireAuth = true) {
  const headers = { 'Content-Type': 'application/json' };
  const currentUser = auth?.currentUser;

  if (currentUser) {
    const token = await currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  } else if (requireAuth) {
    throw new Error('You must be signed in to perform this action.');
  }

  return headers;
}

export async function apiRequest(path, { method = 'GET', body, authRequired = true } = {}) {
  const headers = await getAuthHeaders(authRequired);
  if (body === undefined) {
    delete headers['Content-Type'];
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(
      `Cannot reach backend server at ${API_BASE_URL}. Ensure the Express backend is running.`
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      (typeof payload === 'object' && (payload.message || payload.error)) ||
      (typeof payload === 'string' && payload) ||
      `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return payload;
}

export async function apiDownloadCsv(path, filename) {
  const headers = await getAuthHeaders(true);
  delete headers['Content-Type'];

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Export failed with status ${response.status}`);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
