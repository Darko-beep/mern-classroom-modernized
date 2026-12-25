import crypto from 'crypto'
import { describe, expect, it } from 'vitest'
import { hashPassword, isModernPasswordHash, verifyPassword } from './password'

describe('password helpers', () => {
  it("hashes and verifies bcrypt passwords longer than bcrypt's input limit", async () => {
    const password = 'a'.repeat(100)
    const passwordHash = await hashPassword(password)

    expect(isModernPasswordHash(passwordHash)).toBe(true)
    await expect(verifyPassword(password, passwordHash)).resolves.toBe(true)
    await expect(verifyPassword(`${password}!`, passwordHash)).resolves.toBe(false)
  }, 15000)

  it('verifies legacy SHA-1 hashes so they can be migrated at sign-in', async () => {
    const password = 'classroom-pass'
    const salt = 'legacy-salt'
    const legacyHash = crypto.createHmac('sha1', salt).update(password).digest('hex')

    await expect(verifyPassword(password, legacyHash, salt)).resolves.toBe(true)
    await expect(verifyPassword('wrong-password', legacyHash, salt)).resolves.toBe(false)
  })
})
