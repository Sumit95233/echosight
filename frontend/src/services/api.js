import axios from 'axios';

function resolveApiBaseUrl() {
  if (import.meta.env.VITE_API_URL) {
    return String(import.meta.env.VITE_API_URL).replace(/\/$/, '');
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return '/api';
    }
  }
  return 'http://localhost:8000/api';
}

const API_BASE_URL = resolveApiBaseUrl();

const TOKEN_STORAGE_KEY = 'echosight_access_token';
let unauthorizedHandler = null;

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode failures.
  }
}

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const reqUrl = String(error?.config?.url || '');
    const isAuthCredentialCheck =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/signup') ||
      reqUrl.includes('/auth/demo');

    if (status === 401 && !isAuthCredentialCheck && unauthorizedHandler) {
      unauthorizedHandler(error?.response?.data?.detail || 'Session expired. Please sign in again.');
    }
    return Promise.reject(error);
  }
);

function extractError(error) {
  const detail = error?.response?.data?.detail;
  if (detail) {
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail.map((d) => d.msg || String(d)).join('; ');
    }
    return JSON.stringify(detail);
  }
  if (error?.message) return error.message;
  return 'Unexpected API error. Verify EchoSight backend is running.';
}

// Public status & metrics
export async function checkHealth() {
  const { data } = await api.get('/health');
  return data;
}

export async function fetchModelMetrics() {
  try {
    const { data } = await api.get('/model/metrics');
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

// Authentication endpoints
export async function signupUser({ fullName, email, password }) {
  try {
    const { data } = await api.post('/auth/signup', {
      full_name: fullName,
      email,
      password,
    });
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function loginUser({ email, password }) {
  try {
    const { data } = await api.post('/auth/login', { email, password });
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function demoLoginUser() {
  try {
    const { data } = await api.post('/auth/demo');
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function logoutUser() {
  try {
    const { data } = await api.post('/auth/logout');
    return data;
  } catch {
    return { logged_out: true };
  }
}

export async function fetchEmailStatus() {
  try {
    const { data } = await api.get('/auth/email-status');
    return data;
  } catch {
    return { email_configured: false, provider: 'unconfigured' };
  }
}

export async function requestPasswordReset(email) {
  try {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function confirmPasswordReset({ token, newPassword }) {
  try {
    const { data } = await api.post('/auth/reset-password', {
      token,
      new_password: newPassword,
    });
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function fetchCurrentUser() {
  try {
    const { data } = await api.get('/auth/me');
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

// Protected sentiment analysis & history endpoints
export async function analyzeProductUrl(url, maxItems = 50, useDemoFallback = true) {
  try {
    const { data } = await api.post('/analyze/product', {
      url,
      max_items: maxItems,
      use_demo_fallback: useDemoFallback,
    });
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function analyzeSocialQuery(
  query,
  platform = 'reddit',
  maxItems = 50,
  useDemoFallback = true
) {
  try {
    const { data } = await api.post('/analyze/social', {
      query,
      platform,
      max_items: maxItems,
      use_demo_fallback: useDemoFallback,
    });
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function analyzeRawText(title, texts) {
  try {
    const { data } = await api.post('/analyze/text', { title, texts });
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function analyzeCsvFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  try {
    const { data } = await api.post('/analyze/csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function fetchHistory(limit = 50) {
  try {
    const { data } = await api.get('/history', { params: { limit } });
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function fetchJobById(jobId) {
  try {
    const { data } = await api.get(`/history/${encodeURIComponent(jobId)}`);
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function deleteJobById(jobId) {
  try {
    const { data } = await api.delete(`/history/${encodeURIComponent(jobId)}`);
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

// Authenticated Blob download (keeps JWT strictly in Authorization header, never in URLs)
export async function downloadExportCsv(jobId, sourceLabel = 'report') {
  try {
    const response = await api.get(`/export/${encodeURIComponent(jobId)}`, {
      responseType: 'blob',
    });
    const safeSlug = String(sourceLabel)
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 36)
      .replace(/^_+|_+$/g, '') || 'report';
    const filename = `echosight_${safeSlug}_${String(jobId).slice(0, 8)}.csv`;

    const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
    return filename;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function compareEntities(payload) {
  try {
    const { data } = await api.post('/compare', payload);
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function retrainModel() {
  try {
    const { data } = await api.post('/model/retrain');
    return data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export default api;
