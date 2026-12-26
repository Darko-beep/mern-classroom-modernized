import { describe, expect, it, vi } from 'vitest'
import userCtrl from './user.controller'

const profileDocument = () => ({
  toObject: () => ({
    _id: '507f1f77bcf86cd799439011',
    name: 'Classroom User',
    email: 'user@example.com',
    phone: '+1 555 123 4567',
    about: 'Learning every day.',
    authVersion: 1,
    passwordResetTokenHash: 'should-not-be-returned',
    passwordResetExpires: new Date(),
    passwordResetRequestedAt: new Date(),
    hashed_password: 'not-for-response',
    salt: 'not-for-response'
  })
})

describe('user profile privacy', () => {
  it('returns contact phone only to the profile owner', () => {
    const ownerResponse = { json: vi.fn() }
    userCtrl.read({
      profile: profileDocument(),
      auth: { _id: '507f1f77bcf86cd799439011' }
    }, ownerResponse)

    expect(ownerResponse.json.mock.calls[0][0].phone).toBe('+1 555 123 4567')
    expect(ownerResponse.json.mock.calls[0][0]).not.toHaveProperty('hashed_password')
    expect(ownerResponse.json.mock.calls[0][0]).not.toHaveProperty('salt')
    expect(ownerResponse.json.mock.calls[0][0]).not.toHaveProperty('authVersion')
    expect(ownerResponse.json.mock.calls[0][0]).not.toHaveProperty('passwordResetTokenHash')
    expect(ownerResponse.json.mock.calls[0][0]).not.toHaveProperty('passwordResetExpires')
    expect(ownerResponse.json.mock.calls[0][0]).not.toHaveProperty('passwordResetRequestedAt')

    const visitorResponse = { json: vi.fn() }
    userCtrl.read({
      profile: profileDocument(),
      auth: { _id: '507f1f77bcf86cd799439012' }
    }, visitorResponse)

    expect(visitorResponse.json.mock.calls[0][0]).not.toHaveProperty('phone')
    expect(visitorResponse.json.mock.calls[0][0].about).toBe('Learning every day.')
  })

  it('clears pending reset links when a signed-in user changes their password', async () => {
    const user = {
      setPassword: vi.fn().mockResolvedValue(undefined),
      save: vi.fn().mockResolvedValue(undefined),
      toObject: () => ({
        _id: '507f1f77bcf86cd799439011',
        name: 'Classroom User',
        email: 'user@example.com',
        authVersion: 0,
        passwordResetTokenHash: undefined,
        passwordResetExpires: undefined,
        passwordResetRequestedAt: undefined
      })
    }
    const response = { json: vi.fn() }

    await userCtrl.update({
      profile: user,
      body: { password: 'new-classroom-pass' }
    }, response)

    expect(user.setPassword).toHaveBeenCalledWith('new-classroom-pass')
    expect(user.passwordResetTokenHash).toBeUndefined()
    expect(user.passwordResetExpires).toBeUndefined()
    expect(user.passwordResetRequestedAt).toBeUndefined()
    expect(response.json.mock.calls[0][0]).not.toHaveProperty('authVersion')
    expect(response.json.mock.calls[0][0]).not.toHaveProperty('passwordResetTokenHash')
  })
})
