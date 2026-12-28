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

function createApiError(data, fallbackMessage, status) {
  const error = new Error(
    (data && typeof data.detail === 'string' && data.detail) || fallbackMessage
  );
  error.status = status;
  error.fieldErrors = data && typeof data === 'object' ? data : {};
  return error;
}

export async function registerUser(payload) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/register/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Network error: Unable to reach the server.');
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(data, 'Registration failed. Please check your details.');
  }
  return data;
}

export async function loginUser(credentials) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/login/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(credentials),
    });
  } catch {
    throw new Error('Network error: Unable to reach the server.');
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(data, 'Login failed. Please check your credentials.');
  }
  return data;
}

export async function fetchCurrentUser(accessToken) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/me/`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch {
    throw new Error('Network error: Unable to reach the server.');
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(data, 'Unable to load user profile.', response.status);
  }
  return data;
}

export async function updateCurrentUser(payload, accessToken) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/me/`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    const err = new Error('Network error: Unable to reach the server.');
    err.status = 0;
    throw err;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(
      data,
      response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : 'Unable to update profile. Please check your details.',
      response.status
    );
  }
  return data;
}
