const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function apiUrl(path) {
  return `${API_BASE}${path}`;
}

export function mediaUrl(path) {
  if (!path) return '';
  if (path.startsWith('/uploads/')) return apiUrl(path);
  return path;
}

export async function apiFetch(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  let res;
  try {
    res = await fetch(apiUrl(path), {
      credentials: 'include',
      ...options,
      headers
    });
  } catch {
    const err = new Error('Unable to reach the backend API server. Start it with "npm run dev" from the project root.');
    err.status = 503;
    throw err;
  }

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const fallback =
      res.status >= 500
        ? 'Backend API server is unavailable. Start both servers with "npm run dev" from the project root.'
        : `Request failed (${res.status})`;
    const err = new Error((json && json.error) || fallback);
    err.status = res.status;
    err.data = json;
    throw err;
  }

  return json;
}
