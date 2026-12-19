function getApiBaseUrl() {
  const configuredUrl = import.meta.env.VITE_API_BASE_URL?.trim();

  if (!configuredUrl) {
    if (import.meta.env.PROD) {
      throw new Error(
        'Production API is not configured. Set VITE_API_BASE_URL to the backend URL ending in /api, then rebuild the frontend.'
      );
    }
    return '/api';
  }

  let url;
  try {
    url = new URL(configuredUrl);
  } catch {
    throw new Error(
      'Invalid VITE_API_BASE_URL. Use an absolute backend URL such as https://relife-backend-34gm.onrender.com/api.'
    );
  }

  const apiPath = url.pathname.replace(/\/+$/, '');
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    !apiPath.endsWith('/api') ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'Invalid VITE_API_BASE_URL. Use an http(s) backend URL ending in /api, without credentials, query, or fragment.'
    );
  }

  return `${url.origin}${apiPath}`;
}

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
  const base = `${getApiBaseUrl()}${normalizedPath}`;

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

  const url = buildUrl(endpoint, params);
  let response;
  try {
    response = await fetch(url, fetchOptions);
  } catch {
    throw new Error('Unable to reach the server. Please check that the backend is running.');
  }

  // The API contract is JSON; a successful HTML/empty response often means the frontend served the request.
  let data = null;
  const responseText = await response.text();
  const contentType = response.headers.get('content-type') || '';
  if (responseText.trim() && contentType.includes('application/json')) {
    try {
      data = JSON.parse(responseText);
    } catch {
      if (response.ok) {
        throw new Error(
          `The server returned invalid JSON for ${method} ${endpoint}. Verify that VITE_API_BASE_URL points to the backend API.`
        );
      }
    }
  } else if (responseText.trim() && response.ok) {
    throw new Error(
      `The server returned a non-JSON response for ${method} ${endpoint}. Verify that VITE_API_BASE_URL points to the backend API ending in /api.`
    );
  } else if (!responseText.trim() && response.ok) {
    throw new Error(
      `The server returned an empty response for ${method} ${endpoint}. Verify that the request reached the backend API.`
    );
  }

  if (data === null && response.ok) {
    throw new Error(
      `The server returned no valid JSON for ${method} ${endpoint}. Verify that VITE_API_BASE_URL points to the backend API.`
    );
  }

  if (data !== null && (typeof data !== 'object' || Array.isArray(data)) && response.ok) {
    throw new Error(
      `The server returned an unexpected response for ${method} ${endpoint}. Expected a JSON object from the backend API.`
    );
  }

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
