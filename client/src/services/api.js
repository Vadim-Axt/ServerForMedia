const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/$/, '')

export function authHeaders(extra = {}) {
  const token = localStorage.getItem('media_token')
  return token ? { ...extra, Authorization: `Bearer ${token}` } : extra
}

async function request(url, options = {}) {
  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: authHeaders({
      ...(options.headers || {}),
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    }),
  })

  const contentType = response.headers.get('content-type') || ''
  const body = contentType.includes('application/json') ? await response.json() : await response.text()

  if (!response.ok) {
    const message = typeof body === 'object' && body?.message ? body.message : `Ошибка ${response.status}`
    throw new Error(message)
  }

  return body
}

export function fetchVideos({ page = 1, limit = 12, query = '' } = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (query.trim()) params.set('q', query.trim())
  return request(`/videos?${params.toString()}`)
}

export function streamUrl(videoId) {
  return `${API_BASE}/videos/${encodeURIComponent(videoId)}/stream`
}

export function fetchProgress(videoId) {
  return request(`/history/video/${encodeURIComponent(videoId)}`)
}

export function saveProgress(videoId, progressSeconds, isCompleted) {
  return request('/history/progress', {
    method: 'POST',
    body: JSON.stringify({ videoId, progressSeconds, isCompleted }),
  })
}

export function login(username, password) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export { API_BASE }
