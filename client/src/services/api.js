// Base URL for all backend API requests (proxied to Express during development)
const API_BASE_URL = '/api';

// Single localStorage key used across the app for storing the JWT login token
export const TOKEN_KEY = 'relife_token';

/**
 * Safely reads the saved JWT token from localStorage.
 */
export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/**
 * Saves the JWT token to localStorage after login or registration.
 */
export function setToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    }
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

/**
 * Removes the saved JWT token on logout or when a session expires.
 */
export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Builds the full URL and optionally appends query parameters (skipping empty values).
 */
function buildUrl(endpoint, params) {
  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const base = `${API_BASE_URL}${normalizedPath}`;

  if (!params || typeof params !== 'object') {
    return base;
  }

  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'All') {
      search.append(key, String(value));
    }
  });

  const queryString = search.toString();
  return queryString ? `${base}?${queryString}` : base;
}

/**
 * Core request helper shared by get, post, put, and delete.
 * Attaches the Bearer token automatically, parses JSON, and throws readable errors.
 */
async function request(endpoint, { method = 'GET', body, params, headers = {} } = {}) {
  const token = getToken();
  const requestHeaders = { ...headers };

  // Attach JWT token if the user is logged in
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const fetchOptions = {
    method,
    headers: requestHeaders,
  };

  // Stringify JSON body and set Content-Type header when sending data
  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(body);
  } else if (method !== 'GET' && method !== 'DELETE') {
    requestHeaders['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(buildUrl(endpoint, params), fetchOptions);
  } catch {
    throw new Error('Unable to reach the server. Please check that the backend is running.');
  }

  // Safely parse JSON response (handles empty responses gracefully)
  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  // Throw a descriptive Error when the server returns 4xx or 5xx
  if (!response.ok) {
    const serverMessage =
      data?.message ||
      (Array.isArray(data?.errors) && data.errors[0]) ||
      `Request failed with status ${response.status}`;

    const error = new Error(serverMessage);
    error.status = response.status;
    error.errors = Array.isArray(data?.errors) ? data.errors : [];
    throw error;
  }

  return data;
}

/**
 * Reusable API client supporting GET, POST, PUT, and DELETE requests.
 */
export const api = {
  get(endpoint, options = {}) {
    return request(endpoint, { ...options, method: 'GET' });
  },

  post(endpoint, body, options = {}) {
    return request(endpoint, { ...options, method: 'POST', body });
  },

  put(endpoint, body, options = {}) {
    return request(endpoint, { ...options, method: 'PUT', body });
  },

  delete(endpoint, options = {}) {
    return request(endpoint, { ...options, method: 'DELETE' });
  },
};
