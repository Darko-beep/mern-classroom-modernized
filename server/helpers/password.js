import crypto from 'crypto'
import bcrypt from 'bcryptjs'

const bcryptCost = 12

const preparePassword = (password) => (
  crypto.createHash('sha256').update(password, 'utf8').digest('base64')
)

export const isModernPasswordHash = (passwordHash) => /^\$2[aby]\$/.test(passwordHash || '')

export const hashPassword = (password) => bcrypt.hash(preparePassword(password), bcryptCost)

export const verifyPassword = async (password, passwordHash, legacySalt) => {
  if (isModernPasswordHash(passwordHash)) {
    return bcrypt.compare(preparePassword(password), passwordHash)
  }
  if (!legacySalt || !/^[a-f\d]{40}$/i.test(passwordHash || '')) {
    return false
  }
  const legacyHash = crypto.createHmac('sha1', legacySalt).update(password).digest()
  const storedHash = Buffer.from(passwordHash, 'hex')
  return crypto.timingSafeEqual(legacyHash, storedHash)
}
