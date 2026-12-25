import crypto from 'crypto'

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

export default (req, res, next) => {
  if (safeMethods.has(req.method) || !req.cookies || !req.cookies.t) {
    return next()
  }

  const cookieToken = req.cookies.csrfToken
  const headerToken = req.get('X-CSRF-Token')
  if (!cookieToken || !headerToken) {
    return res.status(403).json({ error: 'CSRF token required' })
  }

  const cookieBuffer = Buffer.from(cookieToken)
  const headerBuffer = Buffer.from(headerToken)
  if (cookieBuffer.length !== headerBuffer.length ||
      !crypto.timingSafeEqual(cookieBuffer, headerBuffer)) {
    return res.status(403).json({ error: 'Invalid CSRF token' })
  }
  return next()
}
