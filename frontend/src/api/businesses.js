import { apiRequest } from './auth';

/**
 * Fetch approved public businesses from the Django REST API.
 */
export async function fetchPublicBusinesses({
  query = '',
  category = 'all',
  city = '',
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (query.trim()) params.set('search', query.trim());
  if (category && category !== 'all') params.set('category', category);
  if (city.trim()) params.set('city', city.trim());

  const queryString = params.toString();
  const data = await apiRequest(`/api/businesses/${queryString ? `?${queryString}` : ''}`, {
    signal,
    requireJson: true,
    fallbackMessage: 'Unable to load businesses.',
  });

  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  throw new Error('Invalid response format: Expected a list of businesses.');
}

/**
 * Register a new draft business for the authenticated customer.
 */
export function registerBusiness(payload, accessToken) {
  return apiRequest('/api/businesses/register/', {
    method: 'POST',
    body: payload,
    auth: true,
    tokenOverride: accessToken,
    statusMessages: {
      401: 'Your session has expired. Please sign in again.',
      403: 'You do not have permission to register a business.',
    },
    fallbackMessage: 'Unable to register business. Please check the form and try again.',
  });
}

/**
 * Fetch active public business categories from the Django REST API.
 */
export async function fetchBusinessCategories({ signal } = {}) {
  const data = await apiRequest('/api/businesses/categories/', {
    signal,
    requireJson: true,
    networkMessage: 'Network error: Unable to load business categories.',
    fallbackMessage: 'Unable to load categories.',
  });

  const list = Array.isArray(data)
    ? data
    : data && Array.isArray(data.results)
      ? data.results
      : null;

  if (!list || !list.every((item) => item && item.id != null && typeof item.name === 'string')) {
    throw new Error('Invalid response format: Expected a list of categories.');
  }

  return list;
}

/**
 * Submit a draft business for administrator review.
 */
export function submitBusinessForReview(businessId, accessToken) {
  return apiRequest(`/api/businesses/${businessId}/submit/`, {
    method: 'POST',
    body: {},
    auth: true,
    tokenOverride: accessToken,
    statusMessages: {
      401: 'Your session has expired. Please sign in again.',
      403: 'You do not have permission to submit this business.',
    },
    fallbackMessage: 'Unable to submit business for review.',
  });
}

/**
 * Fetch the authenticated user's current business registration state
 * ('none' | 'draft' | 'pending' | 'approved').
 */
export async function fetchMyBusinessStatus(accessToken) {
  const data = await apiRequest('/api/businesses/my-status/', {
    auth: true,
    tokenOverride: accessToken,
    fallbackMessage: 'Unable to load business status.',
  });
  return data || { state: 'none', business: null };
}

/**
 * Fetch the approved business owner dashboard data (protected on backend).
 */
export function fetchOwnerDashboard(accessToken, { signal } = {}) {
  return apiRequest('/api/businesses/owner/dashboard/', {
    auth: true,
    tokenOverride: accessToken,
    signal,
    fallbackMessage: 'Unable to load owner dashboard.',
  });
}
