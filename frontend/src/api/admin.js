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

/**
 * Fetch businesses for admin moderation.
 */
export async function fetchAdminBusinesses({ status = 'pending', search = '', signal } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (search.trim()) params.set('search', search.trim());

  let response;
  try {
    response = await authFetch(
      `${API_BASE_URL}/api/businesses/admin/businesses/?${params.toString()}`,
      { method: 'GET', signal }
    );
  } catch (err) {
    if (err.name === 'AbortError' || err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to load businesses.');
    netErr.status = 0;
    throw netErr;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const err = new Error((data && data.detail) || 'Unable to load businesses.');
    err.status = response.status;
    throw err;
  }

  return Array.isArray(data) ? data : data?.results || [];
}

/**
 * Approve a pending business.
 */
export async function approveAdminBusiness(businessId) {
  let response;
  try {
    response = await authFetch(
      `${API_BASE_URL}/api/businesses/admin/businesses/${businessId}/approve/`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }
    );
  } catch (err) {
    if (err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to approve business.');
    netErr.status = 0;
    throw netErr;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const err = new Error((data && data.detail) || 'Unable to approve business.');
    err.status = response.status;
    throw err;
  }

  return data;
}

/**
 * Reject a pending business with a required reason.
 */
export async function rejectAdminBusiness(businessId, rejectionReason) {
  let response;
  try {
    response = await authFetch(
      `${API_BASE_URL}/api/businesses/admin/businesses/${businessId}/reject/`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rejection_reason: rejectionReason }),
      }
    );
  } catch (err) {
    if (err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to reject business.');
    netErr.status = 0;
    throw netErr;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const reasonErr = data?.rejection_reason;
    const msg =
      (Array.isArray(reasonErr) ? reasonErr[0] : reasonErr) ||
      (data && data.detail) ||
      'Unable to reject business.';
    const err = new Error(msg);
    err.status = response.status;
    throw err;
  }

  return data;
}

/**
 * Fetch custom category requests for admin review.
 */
export async function fetchAdminCategories({ status = 'pending', signal } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);

  let response;
  try {
    response = await authFetch(
      `${API_BASE_URL}/api/businesses/admin/categories/?${params.toString()}`,
      { method: 'GET', signal }
    );
  } catch (err) {
    if (err.name === 'AbortError' || err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to load category requests.');
    netErr.status = 0;
    throw netErr;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const err = new Error((data && data.detail) || 'Unable to load category requests.');
    err.status = response.status;
    throw err;
  }

  return Array.isArray(data) ? data : data?.results || [];
}

/**
 * Approve a pending category request.
 */
export async function approveAdminCategory(categoryId) {
  let response;
  try {
    response = await authFetch(
      `${API_BASE_URL}/api/businesses/admin/categories/${categoryId}/approve/`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }
    );
  } catch (err) {
    if (err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to approve category.');
    netErr.status = 0;
    throw netErr;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const err = new Error((data && data.detail) || 'Unable to approve category.');
    err.status = response.status;
    throw err;
  }

  return data;
}

/**
 * Reject a pending category request.
 */
export async function rejectAdminCategory(categoryId) {
  let response;
  try {
    response = await authFetch(
      `${API_BASE_URL}/api/businesses/admin/categories/${categoryId}/reject/`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }
    );
  } catch (err) {
    if (err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to reject category.');
    netErr.status = 0;
    throw netErr;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const err = new Error((data && data.detail) || 'Unable to reject category.');
    err.status = response.status;
    throw err;
  }

  return data;
}
