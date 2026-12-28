import axios from 'axios';

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8000/api'
).replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

function extractError(error) {
  if (error?.response?.data?.detail) {
    return typeof error.response.data.detail === 'string'
      ? error.response.data.detail
      : JSON.stringify(error.response.data.detail);
  }
  if (error?.message) return error.message;
  return 'Unexpected API error. Verify EchoSight backend is running.';
}

export async function checkHealth() {
  const { data } = await api.get('/health');
  return data;
}

export async function analyzeProductUrl(url, maxItems = 30, useDemoFallback = true) {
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
  maxItems = 30,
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

export function getExportCsvUrl(jobId) {
  return `${API_BASE_URL}/export/${encodeURIComponent(jobId)}`;
}

export async function fetchModelMetrics() {
  try {
    const { data } = await api.get('/model/metrics');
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
