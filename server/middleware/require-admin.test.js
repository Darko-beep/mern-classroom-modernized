import { afterEach, describe, expect, it, vi } from 'vitest'
import config from '../../config/config'
import requireAdmin from './require-admin'

const responseMock = () => {
  const response = {
    status: vi.fn(() => response),
    json: vi.fn(() => response)
  }
  return response
}

describe('requireAdmin', () => {
  afterEach(() => {
    config.adminUserId = ''
  })

  it('denies admin requests until an administrator ID is configured', () => {
    const res = responseMock()
    const next = vi.fn()

    requireAdmin({ auth: { _id: '507f1f77bcf86cd799439011' } }, res, next)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(next).not.toHaveBeenCalled()
  })

  it('allows only the configured immutable user ID', () => {
    config.adminUserId = '507f1f77bcf86cd799439011'
    const req = { auth: { _id: '507f1f77bcf86cd799439011' } }
    const next = vi.fn()

    requireAdmin(req, responseMock(), next)

    expect(req.adminUserId).toBe(config.adminUserId)
    expect(next).toHaveBeenCalledOnce()
  })

  it('rejects other authenticated users', () => {
    config.adminUserId = '507f1f77bcf86cd799439011'
    const res = responseMock()
    const next = vi.fn()

    requireAdmin({ auth: { _id: '507f1f77bcf86cd799439012' } }, res, next)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(next).not.toHaveBeenCalled()
  })
})
