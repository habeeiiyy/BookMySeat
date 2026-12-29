import { apiRequest } from './auth';

/**
 * Fetch paginated users for the admin user-management panel.
 */
export function fetchAdminUsers({ search = '', page = 1, signal } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  params.set('page', String(page));

  return apiRequest(`/api/admin/users/?${params.toString()}`, {
    auth: true,
    signal,
    networkMessage: 'Network error: Unable to load users.',
    fallbackMessage: 'Unable to load users.',
  });
}

/**
 * Block or unblock a user account by ID.
 */
export function setAdminUserBlocked(userId, shouldBlock) {
  const action = shouldBlock ? 'block' : 'unblock';
  return apiRequest(`/api/admin/users/${userId}/${action}/`, {
    method: 'POST',
    body: {},
    auth: true,
    networkMessage: `Network error: Unable to ${action} user.`,
    fallbackMessage: `Unable to ${action} user.`,
  });
}

/**
 * Fetch businesses for admin moderation.
 */
export async function fetchAdminBusinesses({ status = 'pending', search = '', signal } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (search.trim()) params.set('search', search.trim());

  const data = await apiRequest(
    `/api/businesses/admin/businesses/?${params.toString()}`,
    {
      auth: true,
      signal,
      networkMessage: 'Network error: Unable to load businesses.',
      fallbackMessage: 'Unable to load businesses.',
    }
  );
  return Array.isArray(data) ? data : data?.results || [];
}

/**
 * Approve a pending business.
 */
export function approveAdminBusiness(businessId) {
  return apiRequest(`/api/businesses/admin/businesses/${businessId}/approve/`, {
    method: 'POST',
    body: {},
    auth: true,
    networkMessage: 'Network error: Unable to approve business.',
    fallbackMessage: 'Unable to approve business.',
  });
}

/**
 * Reject a pending business with a required reason.
 */
export async function rejectAdminBusiness(businessId, rejectionReason) {
  try {
    return await apiRequest(`/api/businesses/admin/businesses/${businessId}/reject/`, {
      method: 'POST',
      body: { rejection_reason: rejectionReason },
      auth: true,
      networkMessage: 'Network error: Unable to reject business.',
      fallbackMessage: 'Unable to reject business.',
    });
  } catch (err) {
    const reasonErr = err.fieldErrors?.rejection_reason;
    if (reasonErr) {
      const msg = Array.isArray(reasonErr) ? reasonErr[0] : reasonErr;
      const customErr = new Error(msg);
      customErr.status = err.status;
      throw customErr;
    }
    throw err;
  }
}

/**
 * Fetch custom category requests for admin review.
 */
export async function fetchAdminCategories({ status = 'pending', signal } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);

  const data = await apiRequest(`/api/businesses/admin/categories/?${params.toString()}`, {
    auth: true,
    signal,
    networkMessage: 'Network error: Unable to load category requests.',
    fallbackMessage: 'Unable to load category requests.',
  });
  return Array.isArray(data) ? data : data?.results || [];
}

/**
 * Approve a pending category request.
 */
export function approveAdminCategory(categoryId) {
  return apiRequest(`/api/businesses/admin/categories/${categoryId}/approve/`, {
    method: 'POST',
    body: {},
    auth: true,
    networkMessage: 'Network error: Unable to approve category.',
    fallbackMessage: 'Unable to approve category.',
  });
}

/**
 * Reject a pending category request.
 */
export function rejectAdminCategory(categoryId) {
  return apiRequest(`/api/businesses/admin/categories/${categoryId}/reject/`, {
    method: 'POST',
    body: {},
    auth: true,
    networkMessage: 'Network error: Unable to reject category.',
    fallbackMessage: 'Unable to reject category.',
  });
}
