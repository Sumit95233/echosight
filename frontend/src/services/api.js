const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.detail || `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return data;
}

export function getHealth() {
  return request('/health');
}

export function analyzeTarget({ target, sourceType, texts, maxItems = 30 }) {
  return request('/analyze', {
    method: 'POST',
    body: JSON.stringify({
      target,
      source_type: sourceType,
      texts: texts || null,
      max_items: maxItems,
    }),
  });
}

export function analyzeSingleText(text) {
  return request('/analyze/text', {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export function getSampleAnalysis(maxItems = 60) {
  return request(`/sample?max_items=${encodeURIComponent(maxItems)}`);
}

export function getHistory(limit = 50, offset = 0) {
  return request(`/history?limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`);
}

export function getAnalysisById(id) {
  return request(`/history/${encodeURIComponent(id)}`);
}

export function deleteAnalysis(id) {
  return request(`/history/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
