const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export const ACCESS_TOKEN_KEY = 'bms_access_token';
export const REFRESH_TOKEN_KEY = 'bms_refresh_token';

let refreshPromise = null;

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens(access, refresh) {
  if (access) localStorage.setItem(ACCESS_TOKEN_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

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

/**
 * Refresh the JWT access token using the stored refresh token.
 * Shares a single in-flight promise so concurrent 401s never trigger duplicate refreshes.
 */
export async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  const refresh = getRefreshToken();
  if (!refresh) {
    clearTokens();
    const err = new Error('Your session has expired. Please sign in again.');
    err.status = 401;
    throw err;
  }

  refreshPromise = (async () => {
    let response;
    try {
      response = await fetch(`${API_BASE_URL}/api/auth/token/refresh/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ refresh }),
      });
    } catch {
      const err = new Error('Network error: Unable to reach the server.');
      err.status = 0;
      throw err;
    }

    const data = await parseJsonSafe(response);
    if (!response.ok || !data || !data.access) {
      clearTokens();
      throw createApiError(data, 'Your session has expired. Please sign in again.', 401);
    }

    setTokens(data.access, data.refresh || refresh);
    return data.access;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

/**
 * Authenticated fetch wrapper that attaches the Bearer token and retries once
 * after refreshing the access token on HTTP 401.
 */
export async function authFetch(url, options = {}) {
  const token = options.tokenOverride || getAccessToken();
  const buildHeaders = (access) => ({
    Accept: 'application/json',
    ...(options.headers || {}),
    ...(access ? { Authorization: `Bearer ${access}` } : {}),
  });

  let response = await fetch(url, {
    ...options,
    headers: buildHeaders(token),
  });

  if (response.status === 401 && getRefreshToken()) {
    const newAccess = await refreshAccessToken();
    response = await fetch(url, {
      ...options,
      headers: buildHeaders(newAccess),
    });
  }

  return response;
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
    throw createApiError(data, 'Registration failed. Please check your details.', response.status);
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
    throw createApiError(data, 'Login failed. Please check your credentials.', response.status);
  }
  return data;
}

export async function logoutUser() {
  const refresh = getRefreshToken();
  const access = getAccessToken();

  try {
    if (refresh && access) {
      await authFetch(`${API_BASE_URL}/api/auth/logout/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      });
    }
  } catch {
    // Even if the server or token is already expired, local logout must succeed.
  } finally {
    clearTokens();
  }
}

export async function fetchCurrentUser(accessToken) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/api/auth/me/`, {
      method: 'GET',
      tokenOverride: accessToken,
    });
  } catch (err) {
    if (err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to reach the server.');
    netErr.status = 0;
    throw netErr;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(data, 'Unable to load user profile.', response.status);
  }
  return data;
}

export async function updateCurrentUser(payload, accessToken) {
  const isFormData = payload instanceof FormData;
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/api/auth/me/`, {
      method: 'PATCH',
      headers: isFormData ? {} : { 'Content-Type': 'application/json' },
      body: isFormData ? payload : JSON.stringify(payload),
      tokenOverride: accessToken,
    });
  } catch (err) {
    if (err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to reach the server.');
    netErr.status = 0;
    throw netErr;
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

export async function requestEmailChange(newEmail, accessToken) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/api/auth/request-email-change/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ new_email: newEmail }),
      tokenOverride: accessToken,
    });
  } catch (err) {
    if (err.status === 401) throw err;
    const netErr = new Error('Network error: Unable to reach the server.');
    netErr.status = 0;
    throw netErr;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(
      data,
      response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : 'Unable to send verification link.',
      response.status
    );
  }
  return data;
}

export async function verifyEmailChange(token) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/verify-email-change/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ token }),
    });
  } catch {
    throw new Error('Network error: Unable to reach the server.');
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(data, 'Email verification failed.', response.status);
  }
  return data;
}

export async function forgotPassword(email) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/forgot-password/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ email }),
    });
  } catch {
    throw new Error('Network error: Unable to reach the server.');
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(data, 'Unable to process password reset request.', response.status);
  }
  return data;
}

export async function resetPassword(payload) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/reset-password/`, {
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
    throw createApiError(data, 'Unable to reset password.', response.status);
  }
  return data;
}


export async function changePassword(payload, accessToken) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/api/auth/change-password/`, {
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

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(
      data,
      response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : 'Unable to change password. Please check your details.',
      response.status
    );
  }
  return data;
}
