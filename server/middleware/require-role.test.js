import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/user.model', () => ({
  default: { findById: vi.fn() }
}))

import User from '../models/user.model'
import config from '../../config/config'
import { requireRole } from './require-role'

const responseMock = () => {
  const response = {
    status: vi.fn(() => response),
    json: vi.fn(() => response)
  }
  return response
}

describe('requireRole', () => {
  afterEach(() => {
    vi.clearAllMocks()
    config.adminUserId = ''
  })

  it('allows a database-confirmed teacher and records the active role', async () => {
    User.findById.mockReturnValue({
      select: () => Promise.resolve({
        _id: 'teacher-id',
        educator: true
      })
    })
    const req = { auth: { _id: 'teacher-id' } }
    const next = vi.fn()

    await requireRole('teacher')(req, responseMock(), next)

    expect(req.accountRole).toBe('teacher')
    expect(next).toHaveBeenCalledOnce()
  })

  it('denies a student from teacher-only actions', async () => {
    User.findById.mockReturnValue({
      select: () => Promise.resolve({
        _id: 'student-id',
        educator: false
      })
    })
    const res = responseMock()
    const next = vi.fn()

    await requireRole('teacher')({ auth: { _id: 'student-id' } }, res, next)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(next).not.toHaveBeenCalled()
  })

  it('denies teachers from student-only actions', async () => {
    User.findById.mockReturnValue({
      select: () => Promise.resolve({
        _id: 'teacher-id',
        educator: true
      })
    })
    const res = responseMock()
    const next = vi.fn()

    await requireRole('student')({ auth: { _id: 'teacher-id' } }, res, next)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(next).not.toHaveBeenCalled()
  })

  it('treats the configured admin identity as a distinct role', async () => {
    config.adminUserId = '507f1f77bcf86cd799439011'
    User.findById.mockReturnValue({
      select: () => Promise.resolve({
        _id: config.adminUserId,
        educator: false
      })
    })
    const req = { auth: { _id: config.adminUserId } }
    const next = vi.fn()

    await requireRole('admin')(req, responseMock(), next)

    expect(req.accountRole).toBe('admin')
    expect(next).toHaveBeenCalledOnce()
  })
})
