import { authFetch } from './auth';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

/**
 * Fetch approved public businesses from the Django REST API.
 * Throws meaningful errors on HTTP, format, or network failures.
 */
export async function fetchPublicBusinesses({ query = '', category = 'all', city = '', signal } = {}) {
  const params = new URLSearchParams();
  if (query.trim()) params.set('search', query.trim());
  if (category && category !== 'all') params.set('category', category);
  if (city.trim()) params.set('city', city.trim());

  const queryString = params.toString();
  const url = `${API_BASE_URL}/api/businesses/${queryString ? `?${queryString}` : ''}`;

  let response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw err;
    }
    throw new Error('Network error: Unable to reach the server.');
  }

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}.`);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Invalid server response: Expected JSON data.');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Invalid server response: Could not parse JSON.');
  }

  if (Array.isArray(data)) {
    return data;
  }
  if (data && Array.isArray(data.results)) {
    return data.results;
  }

  throw new Error('Invalid response format: Expected a list of businesses.');
}


/**
 * Register a new business for the authenticated customer.
 * Sends only the registration fields; owner and status are set by Django.
 */
export async function registerBusiness(payload, accessToken) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/api/businesses/register/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      tokenOverride: accessToken,
    });
  } catch (err) {
    if (err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to reach the server.');
    netErr.status = 0;
    throw netErr;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      (data && typeof data.detail === 'string' && data.detail) ||
      (response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : response.status === 403
          ? 'You do not have permission to register a business.'
          : 'Unable to register business. Please check the form and try again.');
    const err = new Error(message);
    err.status = response.status;
    err.fieldErrors = data && typeof data === 'object' ? data : {};
    throw err;
  }

  return data;
}


/**
 * Fetch active public business categories from the Django REST API.
 */
export async function fetchBusinessCategories({ signal } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/businesses/categories/`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw err;
    }
    throw new Error('Network error: Unable to load business categories.');
  }

  if (!response.ok) {
    throw new Error(`Unable to load categories (status ${response.status}).`);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Invalid server response: Expected JSON categories.');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Invalid server response: Could not parse categories JSON.');
  }

  const list = Array.isArray(data) ? data : data && Array.isArray(data.results) ? data.results : null;
  if (!list || !list.every((item) => item && item.id != null && typeof item.name === 'string')) {
    throw new Error('Invalid response format: Expected a list of categories.');
  }

  return list;
}


/**
 * Submit a draft business for administrator review.
 */
export async function submitBusinessForReview(businessId, accessToken) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/api/businesses/${businessId}/submit/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
      tokenOverride: accessToken,
    });
  } catch (err) {
    if (err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to reach the server.');
    netErr.status = 0;
    throw netErr;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      (data && typeof data.detail === 'string' && data.detail) ||
      (response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : response.status === 403
          ? 'You do not have permission to submit this business.'
          : 'Unable to submit business for review.');
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}


/**
 * Fetch the authenticated user's current business registration state
 * ('none' | 'pending' | 'approved').
 */
export async function fetchMyBusinessStatus(accessToken) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/api/businesses/my-status/`, {
      method: 'GET',
      tokenOverride: accessToken,
    });
  } catch (err) {
    if (err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to reach the server.');
    netErr.status = 0;
    throw netErr;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const err = new Error((data && data.detail) || 'Unable to load business status.');
    err.status = response.status;
    throw err;
  }

  return data || { state: 'none', business: null };
}

/**
 * Fetch the approved business owner dashboard data (protected on backend).
 */
export async function fetchOwnerDashboard(accessToken) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/api/businesses/owner/dashboard/`, {
      method: 'GET',
      tokenOverride: accessToken,
    });
  } catch (err) {
    if (err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to reach the server.');
    netErr.status = 0;
    throw netErr;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const err = new Error((data && data.detail) || 'Unable to load owner dashboard.');
    err.status = response.status;
    throw err;
  }

  return data;
}
