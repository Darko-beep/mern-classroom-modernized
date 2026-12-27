import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/enrollment.model', () => ({
  default: { exists: vi.fn(), find: vi.fn() }
}))
vi.mock('../models/live-class.model', () => ({
  LiveClass: { findById: vi.fn(), find: vi.fn(), create: vi.fn() },
  LiveClassAttendance: { findOne: vi.fn(), find: vi.fn() }
}))
vi.mock('../models/user.model', () => ({
  default: { findById: vi.fn() }
}))
vi.mock('jsonwebtoken', () => ({
  default: { sign: vi.fn(), verify: vi.fn() }
}))

import Enrollment from '../models/enrollment.model'
import { LiveClassAttendance } from '../models/live-class.model'
import User from '../models/user.model'
import jwt from 'jsonwebtoken'
import liveClassCtrl from './live-class.controller'

const responseMock = () => {
  const res = {
    status: vi.fn(() => res),
    json: vi.fn(() => res)
  }
  return res
}

const classFor = (role, ownerId = 'teacher-id') => ({
  _id: 'live-class-id',
  room: 'private-room',
  startsAt: new Date(Date.now() - 1000),
  durationMinutes: 60,
  course: {
    _id: 'course-id',
    published: true,
    instructor: { _id: ownerId }
  }
})

describe('live class access and attendance', () => {
  beforeEach(() => vi.clearAllMocks())

  it('issues a moderator Jitsi token only for the course teacher', async () => {
    jwt.sign.mockReturnValue('signed-jitsi-token')
    User.findById.mockReturnValue({
      select: vi.fn().mockResolvedValue({
        _id: 'teacher-id',
        name: 'Course Teacher',
        email: 'teacher@example.com'
      })
    })
    const res = responseMock()

    await liveClassCtrl.join({
      liveClass: classFor('teacher'),
      auth: { _id: 'teacher-id' },
      accountRole: 'teacher'
    }, res, vi.fn())

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      token: 'signed-jitsi-token',
      room: 'private-room'
    }))
    expect(jwt.sign.mock.calls[0][0].context.user.moderator).toBe(true)
  })

  it('does not issue a student token when the student is not enrolled', async () => {
    Enrollment.exists.mockResolvedValue(null)
    const res = responseMock()

    await liveClassCtrl.join({
      liveClass: classFor('student'),
      auth: { _id: 'student-id' },
      accountRole: 'student'
    }, res, vi.fn())

    expect(res.status).toHaveBeenCalledWith(404)
    expect(jwt.sign).not.toHaveBeenCalled()
  })

  it('stores elapsed time when an enrolled student leaves a live class', async () => {
    jwt.verify.mockReturnValue({
      purpose: 'live-class-attendance',
      liveClassId: 'live-class-id',
      userId: 'student-id'
    })
    Enrollment.exists.mockResolvedValue({ _id: 'enrollment-id' })
    const attendance = {
      active: true,
      lastJoinedAt: new Date(Date.now() - 65000),
      durationSeconds: 12,
      save: vi.fn().mockResolvedValue(undefined)
    }
    LiveClassAttendance.findOne.mockResolvedValue(attendance)
    const res = responseMock()

    await liveClassCtrl.recordAttendance({
      liveClass: classFor('student'),
      auth: { _id: 'student-id' },
      accountRole: 'student',
      body: { event: 'left', attendanceToken: 'a'.repeat(64) }
    }, res, vi.fn())

    expect(attendance.durationSeconds).toBeGreaterThanOrEqual(76)
    expect(attendance.active).toBe(false)
    expect(attendance.lastLeftAt).toBeInstanceOf(Date)
    expect(attendance.save).toHaveBeenCalled()
    expect(res.json).toHaveBeenCalledWith({ recorded: true })
  })
})
