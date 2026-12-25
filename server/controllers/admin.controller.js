import mongoose from 'mongoose'
import Enrollment from '../models/enrollment.model'
import User from '../models/user.model'
import errorHandler from '../helpers/dbErrorHandler'

const studies = async (req, res) => {
  try {
    const [users, enrollments] = await Promise.all([
      User.find().select('name email educator created updated').sort({ created: -1 }),
      Enrollment.find()
        .select('student course lessonStatus completed enrolled updated')
        .populate('student', '_id name email')
        .populate({
          path: 'course',
          select: '_id name instructor',
          populate: { path: 'instructor', select: '_id name' }
        })
        .sort({ enrolled: -1 })
    ])

    return res.json({
      users: users.map((user) => ({
        _id: user._id,
        name: user.name,
        email: user.email,
        educator: user.educator,
        admin: user._id.toString() === req.adminUserId,
        created: user.created,
        updated: user.updated
      })),
      enrollments: enrollments.map((enrollment) => {
        const totalLessons = enrollment.lessonStatus.length
        const completedLessons = enrollment.lessonStatus.reduce(
          (total, lesson) => total + (lesson.complete ? 1 : 0),
          0
        )
        return {
          _id: enrollment._id,
          student: enrollment.student,
          course: enrollment.course,
          enrolled: enrollment.enrolled,
          updated: enrollment.updated,
          completed: enrollment.completed,
          completedLessons,
          totalLessons,
          progressPercent: totalLessons
            ? Math.round((completedLessons / totalLessons) * 100)
            : 0
        }
      })
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const updateEducatorRole = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.userId)) {
    return res.status(400).json({ error: 'Invalid user identifier' })
  }
  try {
    const user = await User.findById(req.params.userId)
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }
    user.educator = req.body.educator
    user.updated = Date.now()
    await user.save()
    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      educator: user.educator
    })
  } catch (err) {
    console.error(err)
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

export default { studies, updateEducatorRole }
