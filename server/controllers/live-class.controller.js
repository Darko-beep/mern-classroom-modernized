import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import Enrollment from '../models/enrollment.model'
import { LiveClass, LiveClassAttendance } from '../models/live-class.model'
import User from '../models/user.model'
import config from '../../config/config'

const heartbeatIntervalMs = 30000
const staleAfterMs = 60000

const isCourseOwner = (course, userId) => {
  const instructorId = course.instructor && (course.instructor._id || course.instructor)
  return instructorId && instructorId.toString() === userId.toString()
}

const canAccessCourse = async (course, req) => {
  if (isCourseOwner(course, req.auth._id)) return true
  if (req.accountRole !== 'student' || !course.published) return false
  return Boolean(await Enrollment.exists({
    course: course._id,
    student: req.auth._id
  }))
}

const loadLiveClass = async (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid live class identifier' })
  }
  try {
    const liveClass = await LiveClass.findById(id).populate({
      path: 'course',
      select: '_id name published instructor',
      populate: { path: 'instructor', select: '_id name' }
    })
    if (!liveClass || !liveClass.course) {
      return res.status(404).json({ error: 'Live class not found' })
    }
    req.liveClass = liveClass
    return next()
  } catch (error) {
    return next(error)
  }
}

const list = async (req, res, next) => {
  try {
    if (!await canAccessCourse(req.course, req)) {
      return res.status(404).json({ error: 'Course not found' })
    }
    const liveClasses = await LiveClass.find({ course: req.course._id }).sort({ startsAt: 1 })
    return res.json(liveClasses.map(({ _id, title, startsAt, durationMinutes, created }) => ({
      _id, title, startsAt, durationMinutes, created
    })))
  } catch (error) {
    return next(error)
  }
}

const create = async (req, res, next) => {
  try {
    const liveClass = await LiveClass.create({
      ...req.body,
      startsAt: new Date(req.body.startsAt),
      course: req.course._id,
      createdBy: req.auth._id,
      room: crypto.randomBytes(24).toString('hex')
    })
    return res.status(201).json({
      _id: liveClass._id,
      title: liveClass.title,
      startsAt: liveClass.startsAt,
      durationMinutes: liveClass.durationMinutes,
      created: liveClass.created
    })
  } catch (error) {
    return next(error)
  }
}

const join = async (req, res, next) => {
  try {
    if (!await canAccessCourse(req.liveClass.course, req)) {
      return res.status(404).json({ error: 'Live class not found' })
    }
    const isOwner = isCourseOwner(req.liveClass.course, req.auth._id)
    const now = Date.now()
    const startsAt = req.liveClass.startsAt.getTime()
    const endsAt = startsAt + req.liveClass.durationMinutes * 60 * 1000
    if (!isOwner && (now < startsAt - 15 * 60 * 1000 || now > endsAt + 30 * 60 * 1000)) {
      return res.status(403).json({ error: 'This live class is outside its join window' })
    }

    const user = await User.findById(req.auth._id).select('name email')
    if (!user) return res.status(401).json({ error: 'Account not found' })
    const appId = config.jitsiJwtAppId
    const token = jwt.sign({
      aud: appId,
      iss: appId,
      sub: config.jitsiDomain,
      room: req.liveClass.room,
      context: {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          moderator: Boolean(isOwner)
        }
      }
    }, config.jitsiJwtSecret, {
      algorithm: 'HS256',
      expiresIn: '2h'
    })
    const attendanceToken = jwt.sign({
      liveClassId: req.liveClass._id.toString(),
      userId: req.auth._id.toString(),
      purpose: 'live-class-attendance'
    }, config.jwtSecret, {
      algorithm: 'HS256',
      expiresIn: '2h'
    })
    return res.json({
      baseUrl: config.jitsiBaseUrl,
      room: req.liveClass.room,
      token,
      displayName: user.name,
      email: user.email,
      attendanceToken
    })
  } catch (error) {
    return next(error)
  }
}

const recordAttendance = async (req, res, next) => {
  try {
    if (!await canAccessCourse(req.liveClass.course, req)) {
      return res.status(404).json({ error: 'Live class not found' })
    }
    if (!req.body.attendanceToken) {
      return res.status(403).json({ error: 'Join the live class before reporting attendance' })
    }
    let attendanceClaim
    try {
      attendanceClaim = jwt.verify(req.body.attendanceToken, config.jwtSecret, {
        algorithms: ['HS256']
      })
    } catch (error) {
      return res.status(403).json({ error: 'Your live class session has expired. Join again.' })
    }
    if (attendanceClaim.purpose !== 'live-class-attendance' ||
        attendanceClaim.liveClassId !== req.liveClass._id.toString() ||
        attendanceClaim.userId !== req.auth._id.toString()) {
      return res.status(403).json({ error: 'This attendance session belongs to another live class or account' })
    }
    const isOwner = isCourseOwner(req.liveClass.course, req.auth._id)
    const nowMs = Date.now()
    const startsAt = req.liveClass.startsAt.getTime()
    const endsAt = startsAt + req.liveClass.durationMinutes * 60 * 1000
    if (!isOwner && (nowMs < startsAt - 15 * 60 * 1000 || nowMs > endsAt + 30 * 60 * 1000)) {
      return res.status(403).json({ error: 'This live class is outside its join window' })
    }
    const now = new Date()
    let attendance = await LiveClassAttendance.findOne({
      liveClass: req.liveClass._id,
      student: req.auth._id
    })

    if (req.body.event === 'joined') {
      if (!attendance) {
        attendance = new LiveClassAttendance({
          liveClass: req.liveClass._id,
          course: req.liveClass.course._id,
          student: req.auth._id,
          firstJoinedAt: now,
          lastJoinedAt: now,
          lastHeartbeatAt: now,
          durationSeconds: 0,
          joinCount: 1,
          active: true
        })
      } else if (!attendance.active) {
        attendance.lastJoinedAt = now
        attendance.lastHeartbeatAt = now
        attendance.joinCount += 1
        attendance.active = true
      } else {
        attendance.lastHeartbeatAt = now
      }
      await attendance.save()
      return res.json({ recorded: true })
    }

    if (!attendance || !attendance.active) {
      return res.status(409).json({ error: 'No active attendance session was found' })
    }
    if (req.body.event === 'heartbeat') {
      attendance.lastHeartbeatAt = now
      await attendance.save()
      return res.json({ recorded: true })
    }

    attendance.durationSeconds += Math.max(
      0,
      Math.floor((now.getTime() - attendance.lastJoinedAt.getTime()) / 1000)
    )
    attendance.lastLeftAt = now
    attendance.lastHeartbeatAt = now
    attendance.active = false
    await attendance.save()
    return res.json({ recorded: true })
  } catch (error) {
    return next(error)
  }
}

const listAttendance = async (req, res, next) => {
  try {
    if (!isCourseOwner(req.liveClass.course, req.auth._id)) {
      return res.status(403).json({ error: 'Only the course teacher can review attendance' })
    }
    const enrollments = await Enrollment.find({ course: req.liveClass.course._id })
      .populate('student', '_id name')
    const attendanceRecords = await LiveClassAttendance.find({
      liveClass: req.liveClass._id
    })
    const byStudent = new Map(attendanceRecords.map((entry) => [
      entry.student.toString(),
      entry
    ]))
    const now = Date.now()
    const roster = await Promise.all(enrollments.filter((enrollment) => enrollment.student).map(async (enrollment) => {
      const record = byStudent.get(enrollment.student._id.toString())
      if (record && record.active &&
          now - record.lastHeartbeatAt.getTime() > staleAfterMs) {
        record.durationSeconds += Math.max(
          0,
          Math.floor((record.lastHeartbeatAt.getTime() - record.lastJoinedAt.getTime()) / 1000) +
            heartbeatIntervalMs / 1000
        )
        record.lastLeftAt = record.lastHeartbeatAt
        record.active = false
        await record.save()
      }
      const liveDuration = record && record.active
        ? Math.floor((now - record.lastJoinedAt.getTime()) / 1000)
        : 0
      return {
        studentId: enrollment.student._id,
        name: enrollment.student.name,
        attended: Boolean(record),
        active: Boolean(record && record.active),
        firstJoinedAt: record && record.firstJoinedAt,
        durationSeconds: record ? record.durationSeconds + liveDuration : 0,
        joinCount: record ? record.joinCount : 0
      }
    }))
    return res.json(roster)
  } catch (error) {
    return next(error)
  }
}

const update = async (req, res, next) => {
  try {
    if (!isCourseOwner(req.liveClass.course, req.auth._id)) {
      return res.status(403).json({ error: 'Only the course teacher can edit this live class' })
    }
    req.liveClass.title = req.body.title
    req.liveClass.startsAt = new Date(req.body.startsAt)
    req.liveClass.durationMinutes = req.body.durationMinutes
    await req.liveClass.save()
    return res.json({
      _id: req.liveClass._id,
      title: req.liveClass.title,
      startsAt: req.liveClass.startsAt,
      durationMinutes: req.liveClass.durationMinutes,
      created: req.liveClass.created
    })
  } catch (error) {
    return next(error)
  }
}

const remove = async (req, res, next) => {
  try {
    if (!isCourseOwner(req.liveClass.course, req.auth._id)) {
      return res.status(403).json({ error: 'Only the course teacher can delete this live class' })
    }
    await LiveClassAttendance.deleteMany({ liveClass: req.liveClass._id })
    await LiveClass.findByIdAndDelete(req.liveClass._id)
    return res.json({ message: 'Live class deleted' })
  } catch (error) {
    return next(error)
  }
}

export default {
  loadLiveClass,
  list,
  create,
  join,
  recordAttendance,
  listAttendance,
  update,
  remove
}
