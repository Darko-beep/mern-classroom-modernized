import mongoose from 'mongoose'
import Course from '../models/course.model'
import Enrollment from '../models/enrollment.model'
import { Activity, ActivitySubmission } from '../models/activity.model'

const loadCourse = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.courseId)) {
    return res.status(400).json({ error: 'Invalid course identifier' })
  }
  try {
    const course = await Course.findById(req.params.courseId)
      .populate('instructor', '_id name')
    if (!course) {
      return res.status(404).json({ error: 'Course not found' })
    }
    req.course = course
    return next()
  } catch (err) {
    return next(err)
  }
}

const toClientActivity = (activity, includeAnswerKey) => {
  const result = activity.toObject ? activity.toObject() : activity
  if (!includeAnswerKey) {
    result.questions = result.questions.map(({ correctAnswer, ...question }) => question)
  }
  return result
}

const canManage = (activity, userId) => (
  activity.course.instructor &&
  activity.course.instructor._id.toString() === userId.toString()
)

const loadActivity = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.activityId)) {
    return res.status(400).json({ error: 'Invalid activity identifier' })
  }
  try {
    const activity = await Activity.findById(req.params.activityId)
      .populate({
        path: 'course',
        select: '_id name published instructor',
        populate: { path: 'instructor', select: '_id name' }
      })
    if (!activity || !activity.course) {
      return res.status(404).json({ error: 'Activity not found' })
    }
    req.activity = activity
    return next()
  } catch (err) {
    return next(err)
  }
}

const list = async (req, res, next) => {
  const instructorId = req.course.instructor && req.course.instructor._id
  const isInstructor = instructorId &&
    instructorId.toString() === req.auth._id.toString()
  if (!isInstructor) {
    if (req.accountRole !== 'student') {
      return res.status(403).json({ error: 'Only students enrolled in this course can view activities' })
    }
    if (!req.course.published) {
      return res.status(404).json({ error: 'Course not found' })
    }
    try {
      const enrollment = await Enrollment.exists({
        course: req.course._id,
        student: req.auth._id
      })
      if (!enrollment) {
        return res.status(403).json({ error: 'Enroll in this course to view its activities' })
      }
    } catch (err) {
      return next(err)
    }
  }
  try {
    const activities = await Activity.find({ course: req.course._id }).sort({ created: 1 })
    return res.json(activities.map((activity) => toClientActivity(activity, Boolean(isInstructor))))
  } catch (err) {
    return next(err)
  }
}

const create = async (req, res, next) => {
  try {
    const { dueAt, ...fields } = req.body
    const activity = await Activity.create({
      ...fields,
      dueAt: dueAt ? new Date(dueAt) : undefined,
      course: req.course._id,
      createdBy: req.auth._id
    })
    return res.status(201).json(toClientActivity(activity, true))
  } catch (err) {
    return next(err)
  }
}

const getSubmission = async (req, res, next) => {
  const manager = canManage(req.activity, req.auth._id)
  if (!manager && req.accountRole !== 'student') {
    return res.status(403).json({ error: 'Only course students can access submissions' })
  }
  if (!manager && !req.activity.course.published) {
    return res.status(404).json({ error: 'Activity not found' })
  }
  if (!manager) {
    try {
      const enrollment = await Enrollment.exists({
        course: req.activity.course._id,
        student: req.auth._id
      })
      if (!enrollment) {
        return res.status(403).json({ error: 'Enroll in this course to access this activity' })
      }
    } catch (err) {
      return next(err)
    }
  }
  return next()
}

const submit = async (req, res, next) => {
  const activity = req.activity
  if (canManage(activity, req.auth._id)) {
    return res.status(403).json({ error: 'Teachers cannot submit work to their own activities' })
  }
  if (activity.dueAt && activity.dueAt.getTime() < Date.now()) {
    return res.status(403).json({ error: 'The submission deadline has passed' })
  }
  let existing
  try {
    existing = await ActivitySubmission.findOne({
      activity: activity._id,
      student: req.auth._id
    })
  } catch (err) {
    return next(err)
  }
  if (existing && existing.gradedAt) {
    return res.status(409).json({ error: 'This submission has already been graded' })
  }
  if (existing && activity.kind !== 'assignment') {
    return res.status(409).json({ error: 'You have already submitted this assessment' })
  }
  const questionIds = new Set(activity.questions.map((question) => question._id.toString()))
  const answerIds = req.body.answers.map((answer) => answer.questionId)
  if (answerIds.some((questionId) => !questionIds.has(questionId)) ||
      new Set(answerIds).size !== answerIds.length) {
    return res.status(400).json({ error: 'Answers must refer to unique questions in this activity' })
  }
  const hasEmptyResponse = activity.questions.some((question) => (
    !req.body.answers.some((answer) => (
      answer.questionId === question._id.toString() && answer.answer.trim()
    ))
  ))
  if (hasEmptyResponse) {
    return res.status(400).json({ error: 'Answer every question before submitting' })
  }

  try {
    const update = {
      $set: {
        course: activity.course._id,
        answers: req.body.answers,
        submittedAt: new Date()
      },
      $unset: { feedback: '', gradedAt: '' }
    }
    if (activity.kind === 'assignment') {
      update.$unset.score = ''
    } else {
      update.$set.score = Math.round(activity.questions.reduce((correct, question) => (
        correct + (req.body.answers.some((answer) => (
          answer.questionId === question._id.toString() &&
          answer.answer.trim() === question.correctAnswer
        )) ? 1 : 0)
      ), 0) / activity.questions.length * 100)
    }
    const submission = activity.kind === 'assignment'
      ? await ActivitySubmission.findOneAndUpdate(
        { activity: activity._id, student: req.auth._id, gradedAt: { $exists: false } },
        update,
        { new: true, upsert: true, runValidators: true }
      )
      : await ActivitySubmission.create({
        activity: activity._id,
        student: req.auth._id,
        ...update.$set,
        gradedAt: new Date()
      })
    return res.status(200).json({
      _id: submission._id,
      answers: submission.answers,
      score: submission.score,
      feedback: submission.feedback,
      submittedAt: submission.submittedAt,
      gradedAt: submission.gradedAt
    })
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'This submission has already been received or graded' })
    }
    return next(err)
  }
}

const ownSubmission = async (req, res, next) => {
  try {
    const submission = await ActivitySubmission.findOne({
      activity: req.activity._id,
      student: req.auth._id
    }).select('answers score feedback submittedAt gradedAt')
    return res.json(submission)
  } catch (err) {
    return next(err)
  }
}

const listSubmissions = async (req, res, next) => {
  if (!canManage(req.activity, req.auth._id)) {
    return res.status(403).json({ error: 'Only the course teacher can review submissions' })
  }
  try {
    const submissions = await ActivitySubmission.find({ activity: req.activity._id })
      .populate('student', '_id name email')
      .sort({ submittedAt: -1 })
    return res.json(submissions)
  } catch (err) {
    return next(err)
  }
}

const gradeSubmission = async (req, res, next) => {
  if (!canManage(req.activity, req.auth._id)) {
    return res.status(403).json({ error: 'Only the course teacher can grade submissions' })
  }
  if (req.activity.kind !== 'assignment') {
    return res.status(400).json({ error: 'Quiz and exam results are graded automatically' })
  }
  if (!mongoose.isValidObjectId(req.params.submissionId)) {
    return res.status(400).json({ error: 'Invalid submission identifier' })
  }
  try {
    const submission = await ActivitySubmission.findOne({
      _id: req.params.submissionId,
      activity: req.activity._id
    })
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' })
    }
    submission.score = req.body.score
    submission.feedback = req.body.feedback
    submission.gradedAt = new Date()
    await submission.save()
    return res.json(submission)
  } catch (err) {
    return next(err)
  }
}

const update = async (req, res, next) => {
  if (!canManage(req.activity, req.auth._id)) {
    return res.status(403).json({ error: 'Only the course teacher can edit this activity' })
  }
  try {
    const fields = { ...req.body }
    if (fields.dueAt !== undefined) {
      fields.dueAt = fields.dueAt ? new Date(fields.dueAt) : undefined
    }
    fields.updated = new Date()
    await Activity.findByIdAndUpdate(req.activity._id, fields, {
      runValidators: true,
      new: true
    })
    const activity = await Activity.findById(req.activity._id)
    return res.json(toClientActivity(activity, true))
  } catch (err) {
    return next(err)
  }
}

const remove = async (req, res, next) => {
  if (!canManage(req.activity, req.auth._id)) {
    return res.status(403).json({ error: 'Only the course teacher can delete this activity' })
  }
  try {
    await ActivitySubmission.deleteMany({ activity: req.activity._id })
    await Activity.findByIdAndDelete(req.activity._id)
    return res.json({ message: 'Activity deleted' })
  } catch (err) {
    return next(err)
  }
}

export default {
  loadActivity,
  loadCourse,
  list,
  create,
  getSubmission,
  submit,
  ownSubmission,
  listSubmissions,
  gradeSubmission,
  update,
  remove
}
