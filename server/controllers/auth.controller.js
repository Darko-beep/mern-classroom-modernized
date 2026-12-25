import User from '../models/user.model'
import jwt from 'jsonwebtoken'
import { expressjwt } from 'express-jwt'
import config from './../../config/config'
import { isModernPasswordHash } from '../helpers/password'
import { accountRole } from '../helpers/account-role'

const signin = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email })
    if (!user)
      return res.status(401).json({ error: 'Email and password do not match.' })

    if (!(await user.authenticate(req.body.password))) {
      return res.status(401).json({ error: 'Email and password do not match.' })
    }

    const role = accountRole(user)
    if (req.expectedRole && role !== req.expectedRole) {
      return res.status(403).json({ error: 'This account cannot use this sign-in portal.' })
    }

    if (!isModernPasswordHash(user.hashed_password)) {
      await user.setPassword(req.body.password)
      await user.save()
    }

    const token = jwt.sign({
      _id: user._id
    }, config.jwtSecret, { algorithm: 'HS256' })

    res.cookie("t", token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.env === 'production',
      maxAge: 24 * 60 * 60 * 1000
    })

    return res.json({
      token,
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

const signout = (req, res) => {
  res.clearCookie('t', {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.env === 'production'
  })
  return res.status('200').json({
    message: "signed out"
  })
}

const jwtOptions = {
  secret: config.jwtSecret,
  algorithms: ['HS256'],
  requestProperty: 'auth'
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
  signout,
  requireSignin,
  optionalSignin,
  hasAuthorization
}
