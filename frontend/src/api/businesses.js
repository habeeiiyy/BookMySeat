const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

/**
 * Fetch approved public businesses from the Django REST API.
 * Returns an empty list if the API is not yet connected or returns no records.
 */
export async function fetchPublicBusinesses({ query = '', category = 'all', city = '', signal } = {}) {
  const params = new URLSearchParams();
  if (query.trim()) params.set('search', query.trim());
  if (category && category !== 'all') params.set('category', category);
  if (city.trim()) params.set('city', city.trim());

  const queryString = params.toString();
  const url = `${API_BASE_URL}/api/businesses/${queryString ? `?${queryString}` : ''}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });

    if (!response.ok) {
      return [];
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return [];
    }

    const data = await response.json();
    if (Array.isArray(data)) {
      return data;
    }
    if (data && Array.isArray(data.results)) {
      return data.results;
    }
    return [];
  } catch {
    return [];
  }
}
