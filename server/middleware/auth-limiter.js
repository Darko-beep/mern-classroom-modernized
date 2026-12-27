import rateLimit from 'express-rate-limit'

const networkLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 150,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Try again later.' }
})

const accountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: false,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  skip: (req) => typeof req.body?.email !== 'string' || req.body.email.length > 254,
  keyGenerator: (req) => req.body.email.trim().toLowerCase(),
  message: { error: 'Too many attempts for this account. Try again later.' }
})

export default [networkLimiter, accountLimiter]
