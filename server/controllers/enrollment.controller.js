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
    if (err.code === 11000) {
      try {
        const existing = await Enrollment.findOne({
          course: req.course._id,
          student: req.auth._id
        })
        if (existing) return res.status(200).json(existing)
      } catch (lookupError) {
        console.error('Could not retrieve existing enrollment:', lookupError)
        return res.status(500).json({ error: 'Could not retrieve enrollment' })
      }
      return res.status(409).json({ error: 'Already enrolled in this course' })
    }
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
                                    .populate({
                                      path: 'course',
                                      populate: { path: 'instructor', select: '_id name' }
                                    })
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

const read = async (req, res) => {
  try {
    const enrollment = req.enrollment
    if (!enrollment.course) {
      return res.status(404).json({ error: 'Course no longer exists' })
    }
    const lessons = enrollment.course.lessons || []
    const existing = new Set(enrollment.lessonStatus.map((status) => status.lesson.toString()))
    const missing = lessons.filter((lesson) => !existing.has(lesson._id.toString()))
    for (const lesson of missing) {
      await Enrollment.updateOne(
        { _id: enrollment._id, 'lessonStatus.lesson': { $ne: lesson._id } },
        { $push: { lessonStatus: { lesson: lesson._id, complete: false } } }
      )
    }
    const progress = missing.length
      ? (await Enrollment.findById(enrollment._id).select('lessonStatus')).lessonStatus
      : enrollment.lessonStatus
    const byLesson = new Map(progress.map((status) => [status.lesson.toString(), status]))
    const result = enrollment.toObject()
    result.lessonStatus = lessons.map((lesson) => byLesson.get(lesson._id.toString()))
      .filter(Boolean)
    return res.json(result)
  } catch (err) {
    console.error('Could not load enrollment progress:', err)
    return res.status(500).json({ error: 'Could not load enrollment progress' })
  }
}

const complete = async (req, res) => {
  const lessonStatus = req.enrollment.lessonStatus
  const targetLesson = lessonStatus.find(
    (status) => status._id.toString() === req.body.lessonStatusId
  )
  const activeLessons = req.enrollment.course && req.enrollment.course.lessons
  if (!targetLesson || !activeLessons ||
      !activeLessons.some((lesson) => lesson._id.toString() === targetLesson.lesson.toString())) {
    return res.status(404).json({ error: 'Lesson progress not found' })
  }
  const courseCompleted = Boolean(activeLessons && activeLessons.length) && activeLessons.every((lesson) => {
    const status = lessonStatus.find((item) => item.lesson.toString() === lesson._id.toString())
    return status && (status._id.toString() === req.body.lessonStatusId
      ? req.body.complete
      : status.complete)
  })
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
    let deletedEnrollment = await enrollment.deleteOne()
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
    const instructorId = req.course.instructor && req.course.instructor._id
    const isInstructor = req.auth && instructorId &&
      instructorId.toString() === req.auth._id.toString()
    if (!req.course.published && !isInstructor) {
      return res.status(404).json({ error: 'Course not found' })
    }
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
