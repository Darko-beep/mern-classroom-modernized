import rateLimit from 'express-rate-limit'

export default rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many password reset attempts. Please wait a little and try again.' }
})
