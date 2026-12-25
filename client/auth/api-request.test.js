import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from './api-request'

describe('cookie-authenticated API requests', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('sends CSRF-protected writes with cookies and without bearer tokens', async () => {
    sessionStorage.setItem('jwt', JSON.stringify({
      user: { _id: 'user-id', role: 'student' },
      csrfToken: 'csrf-value'
    }))
    const fetchMock = vi.fn().mockResolvedValue({ status: 200 })
    vi.stubGlobal('fetch', fetchMock)

    await apiFetch('/api/enrollment/new/course-id', {
      method: 'POST',
      headers: { Authorization: 'Bearer legacy-token' }
    })

    const [, options] = fetchMock.mock.calls[0]
    expect(options.credentials).toBe('include')
    expect(options.headers.get('X-CSRF-Token')).toBe('csrf-value')
    expect(options.headers.has('Authorization')).toBe(false)
  })

  it('bootstraps a CSRF token before a public sign-in request', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ csrfToken: 'fresh-token' })
      })
      .mockResolvedValueOnce({ status: 200 })
    vi.stubGlobal('fetch', fetchMock)

    await apiFetch('/auth/teacher/signin', { method: 'POST' })

    expect(fetchMock.mock.calls[0][0]).toBe('/auth/csrf')
    expect(fetchMock.mock.calls[1][1].headers.get('X-CSRF-Token')).toBe('fresh-token')
  })

  it('refreshes and retries a write rejected for a stale CSRF token', async () => {
    sessionStorage.setItem('jwt', JSON.stringify({
      user: { _id: 'user-id', role: 'student' },
      csrfToken: 'stale-token'
    }))
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        status: 403,
        clone: () => ({ json: async () => ({ error: 'Invalid CSRF token' }) })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ csrfToken: 'refreshed-token' })
      })
      .mockResolvedValueOnce({ status: 200 })
    vi.stubGlobal('fetch', fetchMock)

    await apiFetch('/api/enrollment/complete/id', { method: 'PUT' })

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls[2][1].headers.get('X-CSRF-Token')).toBe('refreshed-token')
  })
})
