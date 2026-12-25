import Enrollment from '../models/enrollment.model'
import errorHandler from './../helpers/dbErrorHandler'

const create = async (req, res) => {
  let newEnrollment = {
    course: req.course,
    student: req.auth,
  }
  newEnrollment.lessonStatus = req.course.lessons.map((lesson)=>{
    return {lesson: lesson, complete:false}
  })
  const enrollment = new Enrollment(newEnrollment)
  try {
    let result = await enrollment.save()
    return res.status(200).json(result)
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

/**
 * Load enrollment and append to req.
 */
const enrollmentByID = async (req, res, next, id) => {
  try {
    let enrollment = await Enrollment.findById(id)
                                    .populate({path: 'course', populate:{ path: 'instructor'}})
                                    .populate('student', '_id name')
    if (!enrollment)
      return res.status('400').json({
        error: "Enrollment not found"
      })
    req.enrollment = enrollment
    next()
  } catch (err) {
    return res.status('400').json({
      error: "Could not retrieve enrollment"
    })
  }
}

const read = (req, res) => {
  return res.json(req.enrollment)
}

const complete = async (req, res) => {
  const lessonStatus = req.enrollment.lessonStatus
  const targetLesson = lessonStatus.find(
    (status) => status._id.toString() === req.body.lessonStatusId
  )
  if (!targetLesson) {
    return res.status(404).json({ error: 'Lesson progress not found' })
  }
  const courseCompleted = lessonStatus.every((status) => (
    status._id.toString() === req.body.lessonStatusId
      ? req.body.complete
      : status.complete
  ))
  const updatedData = {
    'lessonStatus.$.complete': req.body.complete,
    updated: Date.now()
  }
  try {
    const update = { $set: updatedData }
    if (courseCompleted) {
      updatedData.completed = Date.now()
    } else {
      update.$unset = { completed: 1 }
    }
    const result = await Enrollment.updateOne(
      { _id: req.enrollment._id, 'lessonStatus._id': req.body.lessonStatusId },
      update
    )
    if (!result.matchedCount) {
      return res.status(404).json({ error: 'Lesson progress not found' })
    }
    return res.json(result)
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const remove = async (req, res) => {
  try {
    let enrollment = req.enrollment
    let deletedEnrollment = await enrollment.remove()
    res.json(deletedEnrollment)
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const isStudent = (req, res, next) => {
  const studentId = req.enrollment && req.enrollment.student && req.enrollment.student._id
  const isStudent = req.auth && studentId &&
    req.auth._id.toString() === studentId.toString()
  if (!isStudent) {
    return res.status('403').json({
      error: "User is not enrolled"
    })
  }
  next()
}

const canEnroll = (req, res, next) => {
  const instructorId = req.course.instructor && req.course.instructor._id
  if (!req.course.published ||
      (instructorId && instructorId.toString() === req.auth._id.toString())) {
    return res.status(403).json({ error: 'This course is not available for enrollment' })
  }
  return next()
}

const listEnrolled = async (req, res) => {
  try {
    let enrollments = await Enrollment.find({student: req.auth._id}).sort({'completed': 1}).populate('course', '_id name category')
    res.json(enrollments)
  } catch (err) {
    console.log(err)
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const findEnrollment = async (req, res, next) => {
  try {
    let enrollments = await Enrollment.find({course:req.course._id, student: req.auth._id})
    if(enrollments.length == 0){
      next()
    }else{
      res.json(enrollments[0])
    }
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const enrollmentStats = async (req, res) => {
  try {
    let stats = {}
    stats.totalEnrolled = await Enrollment.find({course:req.course._id}).countDocuments()
    stats.totalCompleted = await Enrollment.find({course:req.course._id}).exists('completed', true).countDocuments()
      res.json(stats)
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
} 

export default {
  create,
  enrollmentByID,
  read,
  remove,
  complete,
  isStudent,
  canEnroll,
  listEnrolled,
  findEnrollment,
  enrollmentStats
}
