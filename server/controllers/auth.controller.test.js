import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/user.model', () => ({
  default: { findOne: vi.fn() }
}))

import User from '../models/user.model'
import authCtrl from './auth.controller'

const responseMock = () => {
  const response = {
    status: vi.fn(() => response),
    json: vi.fn(() => response),
    cookie: vi.fn(() => response)
  }
  return response
}

describe('role-specific sign in', () => {
  beforeEach(() => vi.clearAllMocks())

  it('rejects a teacher account from the student sign-in portal', async () => {
    User.findOne.mockResolvedValue({
      _id: 'teacher-id',
      name: 'Teacher',
      email: 'teacher@example.com',
      educator: true,
      hashed_password: '$2b$12$existinghash',
      authenticate: vi.fn().mockResolvedValue(true),
      setPassword: vi.fn(),
      save: vi.fn()
    })
    const res = responseMock()

    await authCtrl.signin({
      body: { email: 'teacher@example.com', password: 'valid-pass' },
      expectedRole: 'student'
    }, res)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(res.json).toHaveBeenCalledWith({
      error: 'This account cannot use this sign-in portal.'
    })
    expect(res.cookie).not.toHaveBeenCalled()
  })
})
