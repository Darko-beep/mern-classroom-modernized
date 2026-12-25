const readSession = () => {
  try {
    return JSON.parse(sessionStorage.getItem('jwt') || 'null')
  } catch (error) {
    return null
  }
}

const writeCsrfToken = (csrfToken) => {
  const session = readSession()
  if (session && csrfToken) {
    sessionStorage.setItem('jwt', JSON.stringify({ ...session, csrfToken }))
  }
}

const ensureCsrfToken = async (forceRefresh = false) => {
  const session = readSession()
  if (!forceRefresh && session && session.csrfToken) return session.csrfToken

  const response = await fetch('/auth/csrf', { credentials: 'include' })
  const result = await response.json()
  if (!response.ok || !result.csrfToken) {
    throw new Error(result.error || 'Unable to initialize request protection')
  }
  writeCsrfToken(result.csrfToken)
  return result.csrfToken
}

export const apiFetch = async (url, options = {}) => {
  const method = (options.method || 'GET').toUpperCase()
  const headers = new Headers(options.headers || {})
  headers.delete('Authorization')

  const requiresCsrf = !['GET', 'HEAD', 'OPTIONS'].includes(method)
  if (requiresCsrf) headers.set('X-CSRF-Token', await ensureCsrfToken())

  const requestOptions = {
    ...options,
    method,
    headers,
    credentials: 'include'
  }
  let response = await fetch(url, requestOptions)
  if (requiresCsrf && response.status === 403) {
    const result = await response.clone().json().catch(() => ({}))
    if (result.error === 'CSRF token required' || result.error === 'Invalid CSRF token') {
      headers.set('X-CSRF-Token', await ensureCsrfToken(true))
      response = await fetch(url, requestOptions)
    }
  }
  return response
}

export const setSessionCsrfToken = writeCsrfToken
