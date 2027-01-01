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
  const detail = data && typeof data.detail === 'string' ? data.detail : '';
  const error = new Error(detail || fallbackMessage);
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

export async function apiRequest(path, options = {}) {
  // STEP 1: Read the settings (with default values)
  const {
    method = 'GET',
    body,                    // data to send
    auth = false,            // login needed?
    tokenOverride,           // use a specific token
    signal,                  // to cancel the request
    fallbackMessage = 'Request failed.',
    networkMessage = 'Network error: Unable to reach the server.',
    statusMessages = {},     // messages per status code
    requireJson = false,     // must the reply be JSON?
  } = options;

  // STEP 2: Prepare the request
  const isFile = body instanceof FormData;
  const headers = { Accept: 'application/json' };
  if (body !== undefined && !isFile) {
    headers['Content-Type'] = 'application/json';
  }
  const request = {
    method,
    headers,
    signal,
    tokenOverride,
    body: isFile ? body : JSON.stringify(body), // stays empty if there's no body
  };

  // STEP 3: Send it
  const url = `${API_BASE_URL}${path}`;
  let response;
  try {
    response = auth ? await authFetch(url, request) : await fetch(url, request);
  } catch (error) {
    // Cancelled or session expired: pass it on as it is
    if (error.name === 'AbortError' || error.status === 401) throw error;
    // Anything else: treat as a network problem
    throw createApiError(null, networkMessage, 0);
  }

  // STEP 4: Read the reply
  const data = await parseJsonSafe(response);

  // STEP 5: Check for problems
  if (!response.ok) {
    const message = statusMessages[response.status] || fallbackMessage;
    throw createApiError(data, message, response.status);
  }
  if (requireJson && data === null) {
    throw createApiError(null, 'Invalid server response: Expected JSON data.', response.status);
  }

  // STEP 6: Success
  return data;
}

export function sendSignupOTP(payload) {
  return apiRequest('/api/auth/signup/send-otp/', {
    method: 'POST',
    body: payload,
    fallbackMessage: 'Unable to send verification OTP.',
  });
}

export function verifySignupOTP(payload) {
  return apiRequest('/api/auth/signup/verify-otp/', {
    method: 'POST',
    body: payload,
    fallbackMessage: 'OTP verification failed.',
  });
}

export function loginUser(credentials) {
  return apiRequest('/api/auth/login/', {
    method: 'POST',
    body: credentials,
    fallbackMessage: 'Login failed. Please check your credentials.',
  });
}

export function googleAuth(credential) {
  return apiRequest('/api/auth/google/', {
    method: 'POST',
    body: { credential },
    fallbackMessage: 'Google sign-in failed. Please try again.',
  });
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

export function fetchCurrentUser(accessToken) {
  return apiRequest('/api/auth/me/', {
    method: 'GET',
    auth: true,
    tokenOverride: accessToken,
    fallbackMessage: 'Unable to load user profile.',
  });
}

export function updateCurrentUser(payload, accessToken) {
  return apiRequest('/api/auth/me/', {
    method: 'PATCH',
    body: payload,
    auth: true,
    tokenOverride: accessToken,
    statusMessages: { 401: 'Your session has expired. Please sign in again.' },
    fallbackMessage: 'Unable to update profile. Please check your details.',
  });
}

export function changePassword(payload, accessToken) {
  return apiRequest('/api/auth/change-password/', {
    method: 'POST',
    body: payload,
    auth: true,
    tokenOverride: accessToken,
    statusMessages: { 401: 'Your session has expired. Please sign in again.' },
    fallbackMessage: 'Unable to change password. Please check your details.',
  });
}

export function sendPasswordResetOTP(email) {
  return apiRequest('/api/auth/password-reset/send-otp/', {
    method: 'POST',
    body: { email },
    fallbackMessage: 'Unable to send password reset OTP.',
  });
}

export function confirmPasswordResetOTP(payload) {
  return apiRequest('/api/auth/password-reset/confirm/', {
    method: 'POST',
    body: payload,
    fallbackMessage: 'Unable to reset password.',
  });
}

export function sendEmailChangeOTP(newEmail, accessToken) {
  return apiRequest('/api/auth/email-change/send-otp/', {
    method: 'POST',
    body: { new_email: newEmail },
    auth: true,
    tokenOverride: accessToken,
    statusMessages: { 401: 'Your session has expired. Please sign in again.' },
    fallbackMessage: 'Unable to send email verification OTP.',
  });
}

export function verifyEmailChangeOTP(payload, accessToken) {
  return apiRequest('/api/auth/email-change/verify-otp/', {
    method: 'POST',
    body: payload,
    auth: true,
    tokenOverride: accessToken,
    statusMessages: { 401: 'Your session has expired. Please sign in again.' },
    fallbackMessage: 'Email OTP verification failed.',
  });
}
