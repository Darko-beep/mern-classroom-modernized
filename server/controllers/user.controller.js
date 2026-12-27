import User from '../models/user.model'
import errorHandler from './../helpers/dbErrorHandler'
import Course from '../models/course.model'
import Enrollment from '../models/enrollment.model'
import { cleanupCourse } from '../services/course-cleanup'

const create = async (req, res) => {
  try {
    const { password, ...profile } = req.body
    const user = new User(profile)
    await user.setPassword(password)
    await user.save()
    return res.status(200).json({
      message: "Successfully signed up!"
    })
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

/**
 * Load user and append to req.
 */
const userByID = async (req, res, next, id) => {
  try {
    let user = await User.findById(id)
    if (!user)
      return res.status('400').json({
        error: "User not found"
      })
    req.profile = user
    next()
  } catch (err) {
    return res.status('400').json({
      error: "Could not retrieve user"
    })
  }
}

const read = (req, res) => {
  const profile = req.profile.toObject()
  delete profile.hashed_password
  delete profile.salt
  delete profile.authVersion
  delete profile.passwordResetTokenHash
  delete profile.passwordResetExpires
  delete profile.passwordResetRequestedAt
  if (req.auth._id.toString() !== profile._id.toString()) {
    delete profile.phone
  }
  return res.json(profile)
}

const list = async (req, res) => {
  try {
    let users = await User.find().select('name email updated created')
    res.json(users)
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const update = async (req, res) => {
  try {
    let user = req.profile
    const { name, email, password, phone, about } = req.body
    if (name !== undefined) user.name = name
    if (email !== undefined) user.email = email
    if (password !== undefined) {
      await user.setPassword(password)
      user.passwordResetTokenHash = undefined
      user.passwordResetExpires = undefined
      user.passwordResetRequestedAt = undefined
    }
    if (phone !== undefined) user.phone = phone
    if (about !== undefined) user.about = about
    user.updated = Date.now()
    await user.save()
    const safeUser = user.toObject()
    delete safeUser.hashed_password
    delete safeUser.salt
    delete safeUser.authVersion
    delete safeUser.passwordResetTokenHash
    delete safeUser.passwordResetExpires
    delete safeUser.passwordResetRequestedAt
    res.json(safeUser)
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const remove = async (req, res) => {
  try {
    let user = req.profile
    const courses = await Course.find({ instructor: user._id }).select('_id')
    await Promise.all(courses.map((course) => cleanupCourse(course._id)))
    await Enrollment.deleteMany({ student: user._id })
    await user.deleteOne()
    let deletedUser = user
    const safeUser = deletedUser.toObject()
    delete safeUser.hashed_password
    delete safeUser.salt
    delete safeUser.authVersion
    delete safeUser.passwordResetTokenHash
    delete safeUser.passwordResetExpires
    delete safeUser.passwordResetRequestedAt
    res.json(safeUser)
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const isEducator = (req, res, next) => {
  const isEducator = req.profile && req.profile.educator
  if (!isEducator) {
    return res.status('403').json({
      error: "User is not an educator"
    })
  }
  next()
}

export default {
  create,
  userByID,
  read,
  list,
  remove,
  update,
  isEducator
}
