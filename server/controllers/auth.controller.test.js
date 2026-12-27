import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/user.model', () => ({
  default: { findOne: vi.fn() }
}))

import User from '../models/user.model'
import authCtrl from './auth.controller'
import jwt from 'jsonwebtoken'
import config from '../../config/config'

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
      error: 'This account uses a different sign-in page. Choose the right one below and try again.'
    })
    expect(res.cookie).not.toHaveBeenCalled()
  })

  it('sets the HttpOnly session cookie and does not return the JWT', async () => {
    User.findOne.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      name: 'Student',
      email: 'student@example.com',
      educator: false,
      hashed_password: '$2b$12$existinghash',
      authenticate: vi.fn().mockResolvedValue(true),
      save: vi.fn()
    })
    const res = responseMock()

    await authCtrl.signin({
      body: { email: 'student@example.com', password: 'valid-pass' }
    }, res)

    expect(res.cookie.mock.calls[0][0]).toBe('t')
    expect(res.cookie.mock.calls[0][2]).toMatchObject({
      httpOnly: true,
      sameSite: 'strict',
      path: '/'
    })
    expect(res.cookie.mock.calls[1][0]).toBe('csrfToken')
    const payload = jwt.verify(res.cookie.mock.calls[0][1], config.jwtSecret)
    expect(payload.exp - payload.iat).toBe(24 * 60 * 60)
    expect(res.json.mock.calls[0][0]).toMatchObject({
      user: { role: 'student', email: 'student@example.com' }
    })
    expect(res.json.mock.calls[0][0]).not.toHaveProperty('token')
  })
})
