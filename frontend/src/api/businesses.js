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
