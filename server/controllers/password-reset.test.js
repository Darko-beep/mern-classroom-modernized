import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/user.model', () => ({
  default: {
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
    updateOne: vi.fn(),
    findById: vi.fn()
  }
}))

vi.mock('../helpers/password', () => ({
  hashPassword: vi.fn(),
  isModernPasswordHash: vi.fn()
}))

vi.mock('../services/password-reset-mailer', () => ({
  sendPasswordResetEmail: vi.fn()
}))

import User from '../models/user.model'
import { hashPassword } from '../helpers/password'
import { sendPasswordResetEmail } from '../services/password-reset-mailer'
import jwt from 'jsonwebtoken'
import config from '../../config/config'
import authCtrl from './auth.controller'

const responseMock = () => {
  const response = {
    status: vi.fn(() => response),
    json: vi.fn(() => response),
    clearCookie: vi.fn(() => response)
  }
  return response
}

describe('password recovery', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns the same accepted response for an unknown email without sending mail', async () => {
    User.findOne.mockResolvedValue(null)
    const res = responseMock()

    await authCtrl.requestPasswordReset({
      body: { email: 'unknown@example.com' }
    }, res)

    expect(res.status).toHaveBeenCalledWith(202)
    expect(res.json.mock.calls[0][0].message).toMatch(/If that email belongs to an account/)
    expect(sendPasswordResetEmail).not.toHaveBeenCalled()
  })

  it('emails a one-time link while storing only its hash', async () => {
    const account = { _id: '507f1f77bcf86cd799439011', email: 'student@example.com' }
    User.findOne.mockResolvedValue(account)
    User.findOneAndUpdate.mockResolvedValue(account)
    sendPasswordResetEmail.mockResolvedValue(undefined)
    const res = responseMock()

    await authCtrl.requestPasswordReset({
      body: { email: 'STUDENT@example.com' }
    }, res)

    const [filter, update] = User.findOneAndUpdate.mock.calls[0]
    const resetLink = new URL(sendPasswordResetEmail.mock.calls[0][0].resetUrl)
    const rawToken = new URLSearchParams(resetLink.hash.slice(1)).get('token')
    expect(sendPasswordResetEmail).toHaveBeenCalledWith(expect.objectContaining({
      to: account.email
    }))
    expect(resetLink.pathname).toBe('/reset-password')
    expect(rawToken).toMatch(/^[a-f\d]{64}$/)
    expect(update.$set.passwordResetTokenHash).not.toBe(rawToken)
    expect(update.$set.passwordResetTokenHash).toMatch(/^[a-f\d]{64}$/)
    expect(filter.$or).toHaveLength(3)
    expect(res.status).toHaveBeenCalledWith(202)
  })

  it('updates the password once and revokes existing sessions', async () => {
    const account = { _id: '507f1f77bcf86cd799439011' }
    User.findOne.mockResolvedValue(account)
    User.findOneAndUpdate.mockResolvedValue(account)
    hashPassword.mockResolvedValue('$2b$12$new-hash')
    const res = responseMock()

    await authCtrl.resetPassword({
      body: { token: 'a'.repeat(64), password: 'new-classroom-pass' }
    }, res)

    const [filter, update] = User.findOneAndUpdate.mock.calls[0]
    expect(update.$set.hashed_password).toBe('$2b$12$new-hash')
    expect(update.$inc.authVersion).toBe(1)
    expect(update.$unset.passwordResetTokenHash).toBe(1)
    expect(filter.passwordResetTokenHash).not.toBe('a'.repeat(64))
    expect(res.clearCookie).toHaveBeenCalledWith('t', expect.objectContaining({ httpOnly: true }))
    expect(res.json.mock.calls[0][0].message).toMatch(/Your password has been updated/)
  })

  it('rejects an expired or already-used link', async () => {
    User.findOne.mockResolvedValue(null)
    const res = responseMock()

    await authCtrl.resetPassword({
      body: { token: 'a'.repeat(64), password: 'new-classroom-pass' }
    }, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(User.findOneAndUpdate).not.toHaveBeenCalled()
  })

  it('rejects sessions created before a password reset', async () => {
    User.findById.mockReturnValue({
      select: vi.fn().mockResolvedValue({ authVersion: 1 })
    })
    const token = jwt.sign({
      _id: '507f1f77bcf86cd799439011',
      authVersion: 0
    }, config.jwtSecret)
    const req = {
      cookies: { t: token },
      get: vi.fn()
    }
    const error = await new Promise((resolve) => {
      authCtrl.requireSignin(req, {}, resolve)
    })

    expect(error.name).toBe('UnauthorizedError')
  })
})
