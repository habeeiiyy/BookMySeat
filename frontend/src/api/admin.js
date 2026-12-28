import { authFetch } from './auth';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

async function parseJsonSafe(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Fetch paginated users for the admin user-management panel.
 */
export async function fetchAdminUsers({ search = '', page = 1, signal } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  params.set('page', String(page));

  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/api/admin/users/?${params.toString()}`, {
      method: 'GET',
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError' || err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to load users.');
    netErr.status = 0;
    throw netErr;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const err = new Error((data && data.detail) || 'Unable to load users.');
    err.status = response.status;
    throw err;
  }

  return data;
}

/**
 * Block or unblock a user account by ID.
 */
export async function setAdminUserBlocked(userId, shouldBlock) {
  const action = shouldBlock ? 'block' : 'unblock';
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/api/admin/users/${userId}/${action}/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
  } catch (err) {
    if (err.status === 401) throw err;
    const netErr = new Error(`Network error: Unable to ${action} user.`);
    netErr.status = 0;
    throw netErr;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const err = new Error((data && data.detail) || `Unable to ${action} user.`);
    err.status = response.status;
    throw err;
  }

  return data;
}
