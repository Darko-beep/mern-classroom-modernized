import User from '../models/user.model'
import jwt from 'jsonwebtoken'
import { expressjwt } from 'express-jwt'
import config from '../../config/config'
import { hashPassword, isModernPasswordHash } from '../helpers/password'
import { accountRole } from '../helpers/account-role'
import crypto from 'crypto'
import { sendPasswordResetEmail } from '../services/password-reset-mailer'

const signin = async (req, res) => {
  try {
    const email = req.body.email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const user = await User.findOne({ email: { $regex: `^${email}$`, $options: 'i' } })
    if (!user)
      return res.status(401).json({ error: 'Email and password do not match.' })

    if (!(await user.authenticate(req.body.password))) {
      return res.status(401).json({ error: 'Email and password do not match.' })
    }

    const role = accountRole(user)
    if (req.expectedRole && role !== req.expectedRole) {
      return res.status(403).json({ error: 'This account uses a different sign-in page. Choose the right one below and try again.' })
    }

    if (!isModernPasswordHash(user.hashed_password)) {
      await user.setPassword(req.body.password)
      await user.save()
    }

    const token = jwt.sign({
      _id: user._id,
      authVersion: user.authVersion || 0
    }, config.jwtSecret, { algorithm: 'HS256', expiresIn: '1d' })
    const csrfToken = crypto.randomBytes(32).toString('hex')

    res.cookie('t', token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: config.env === 'production',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/'
    })
    res.cookie('csrfToken', csrfToken, {
      httpOnly: false,
      sameSite: 'strict',
      secure: config.env === 'production',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/'
    })

    return res.json({
      csrfToken,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        educator: user.educator,
        admin: role === 'admin',
        role
      }
    })

  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Could not sign in' })
  }
}

const requestPasswordReset = async (req, res) => {
  if (!config.validAppBaseUrl || (config.env === 'production' && (
    !config.smtp ||
    !config.mailFrom ||
    !config.appBaseUrl.startsWith('https://')
  ))) {
    return res.status(503).json({
      error: 'Password recovery is not set up yet. Please contact your classroom administrator.'
    })
  }

  try {
    const email = req.body.email.trim()
    const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const account = await User.findOne({
      email: { $regex: `^${escapedEmail}$`, $options: 'i' }
    })

    if (account) {
      const resetToken = crypto.randomBytes(32).toString('hex')
      const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex')
      const now = new Date()
      const eligibleSince = new Date(now.getTime() - 60 * 1000)
      const resetAccount = await User.findOneAndUpdate({
        _id: account._id,
        $or: [
          { passwordResetRequestedAt: { $exists: false } },
          { passwordResetRequestedAt: null },
          { passwordResetRequestedAt: { $lte: eligibleSince } }
        ]
      }, {
        $set: {
          passwordResetTokenHash: resetTokenHash,
          passwordResetExpires: new Date(now.getTime() + 30 * 60 * 1000),
          passwordResetRequestedAt: now
        }
      }, { new: true })

      if (resetAccount) {
        const resetUrl = new URL('/reset-password', config.appBaseUrl)
        resetUrl.hash = new URLSearchParams({ token: resetToken }).toString()
        try {
          await sendPasswordResetEmail({
            to: resetAccount.email,
            resetUrl: resetUrl.toString()
          })
        } catch (mailError) {
          console.error('Could not deliver a password reset email:', mailError)
          await User.updateOne({
            _id: resetAccount._id,
            passwordResetTokenHash: resetTokenHash
          }, {
            $unset: {
              passwordResetTokenHash: 1,
              passwordResetExpires: 1,
              passwordResetRequestedAt: 1
            }
          })
        }
      }
    }

    return res.status(202).json({
      message: 'If that email belongs to an account, a reset link will arrive shortly. Check your spam folder too.'
    })
  } catch (err) {
    console.error('Could not start password recovery:', err)
    return res.status(500).json({
      error: 'We could not start password recovery right now. Please try again in a moment.'
    })
  }
}

const resetPassword = async (req, res) => {
  try {
    const resetTokenHash = crypto.createHash('sha256').update(req.body.token).digest('hex')
    const now = new Date()
    const account = await User.findOne({
      passwordResetTokenHash: resetTokenHash,
      passwordResetExpires: { $gt: now }
    })
    if (!account) {
      return res.status(400).json({
        error: 'That reset link has expired or was already used. Request a new one to continue.'
      })
    }

    const passwordHash = await hashPassword(req.body.password)
    const updatedAccount = await User.findOneAndUpdate({
      _id: account._id,
      passwordResetTokenHash: resetTokenHash,
      passwordResetExpires: { $gt: new Date() }
    }, {
      $set: {
        hashed_password: passwordHash,
        updated: new Date()
      },
      $unset: {
        salt: 1,
        passwordResetTokenHash: 1,
        passwordResetExpires: 1,
        passwordResetRequestedAt: 1
      },
      $inc: { authVersion: 1 }
    }, { new: true })

    if (!updatedAccount) {
      return res.status(400).json({
        error: 'That reset link has expired or was already used. Request a new one to continue.'
      })
    }

    const cookieOptions = {
      httpOnly: true,
      sameSite: 'strict',
      secure: config.env === 'production',
      path: '/'
    }
    res.clearCookie('t', cookieOptions)
    res.clearCookie('csrfToken', { ...cookieOptions, httpOnly: false })
    return res.json({
      message: 'Your password has been updated. Sign in with your new password.'
    })
  } catch (err) {
    console.error('Could not reset password:', err)
    return res.status(500).json({
      error: 'We could not update your password right now. Please try again.'
    })
  }
}

const signout = (req, res) => {
  res.clearCookie('t', {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.env === 'production',
    path: '/'
  })
  res.clearCookie('csrfToken', {
    httpOnly: false,
    sameSite: 'strict',
    secure: config.env === 'production',
    path: '/'
  })
  return res.status(200).json({
    message: "signed out"
  })
}

const csrfToken = (req, res) => {
  const token = crypto.randomBytes(32).toString('hex')
  res.cookie('csrfToken', token, {
    httpOnly: false,
    sameSite: 'strict',
    secure: config.env === 'production',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/'
  })
  return res.json({ csrfToken: token })
}

const jwtOptions = {
  secret: config.jwtSecret,
  algorithms: ['HS256'],
  requestProperty: 'auth',
  isRevoked: async (req, token) => {
    const user = await User.findById(token.payload._id).select('authVersion')
    if (!user) return true
    return (user.authVersion || 0) !== (token.payload.authVersion || 0)
  },
  getToken: (req) => {
    if (req.cookies && req.cookies.t) return req.cookies.t
    const authorization = req.get('Authorization')
    if (authorization && authorization.startsWith('Bearer ')) {
      return authorization.slice(7)
    }
    return null
  }
}
const requireSignin = expressjwt(jwtOptions)
const optionalSignin = expressjwt({ ...jwtOptions, credentialsRequired: false })

const hasAuthorization = (req, res, next) => {
  const authorized = req.profile && req.auth &&
    req.profile._id.toString() === req.auth._id.toString()
  if (!(authorized)) {
    return res.status('403').json({
      error: "User is not authorized"
    })
  }
  next()
}

export default {
  signin,
  requestPasswordReset,
  resetPassword,
  signout,
  csrfToken,
  requireSignin,
  optionalSignin,
  hasAuthorization
}
