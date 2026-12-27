import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/enrollment.model', () => ({
  default: { exists: vi.fn() }
}))
vi.mock('../models/activity.model', () => ({
  Activity: { findById: vi.fn(), find: vi.fn(), create: vi.fn() },
  ActivitySubmission: {
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
    create: vi.fn(),
    find: vi.fn()
  }
}))

import { ActivitySubmission } from '../models/activity.model'
import activityCtrl from './activity.controller'

const responseMock = () => {
  const response = {
    status: vi.fn(() => response),
    json: vi.fn((value) => value)
  }
  return response
}

describe('activity submissions', () => {
  beforeEach(() => vi.clearAllMocks())

  it('automatically scores quiz answers without returning the correct answer', async () => {
    const questionId = '507f1f77bcf86cd799439011'
    ActivitySubmission.findOne.mockResolvedValue(null)
    ActivitySubmission.create.mockResolvedValue({
      _id: 'submission-id',
      answers: [{ questionId, answer: 'Correct' }],
      score: 100,
      submittedAt: new Date()
    })
    const req = {
      activity: {
        _id: 'activity-id',
        kind: 'quiz',
        questions: [{
          _id: questionId,
          correctAnswer: 'Correct'
        }],
        course: { _id: 'course-id', instructor: { _id: 'teacher-id' } }
      },
      auth: { _id: 'student-id' },
      body: { answers: [{ questionId, answer: 'Correct' }] }
    }
    const res = responseMock()

    await activityCtrl.submit(req, res, vi.fn())

    expect(ActivitySubmission.create.mock.calls[0][0].score).toBe(100)
    expect(ActivitySubmission.create.mock.calls[0][0].gradedAt).toBeInstanceOf(Date)
    expect(res.json.mock.calls[0][0]).not.toHaveProperty('correctAnswer')
    expect(res.json.mock.calls[0][0].score).toBe(100)
  })

  it('rejects repeated quiz submissions regardless of the previous score', async () => {
    ActivitySubmission.findOne.mockResolvedValue({ score: 50 })
    const res = responseMock()
    await activityCtrl.submit({
      activity: {
        _id: 'activity-id',
        kind: 'quiz',
        course: { _id: 'course-id', instructor: { _id: 'teacher-id' } }
      },
      auth: { _id: 'student-id' },
      body: { answers: [] }
    }, res, vi.fn())
    expect(res.status).toHaveBeenCalledWith(409)
    expect(ActivitySubmission.create).not.toHaveBeenCalled()
  })

  it('rejects concurrent duplicate assessment submissions', async () => {
    ActivitySubmission.findOne.mockResolvedValue(null)
    ActivitySubmission.create.mockRejectedValue({ code: 11000 })
    const questionId = '507f1f77bcf86cd799439011'
    const res = responseMock()
    await activityCtrl.submit({
      activity: {
        _id: 'activity-id',
        kind: 'exam',
        questions: [{ _id: questionId, correctAnswer: 'Yes' }],
        course: { _id: 'course-id', instructor: { _id: 'teacher-id' } }
      },
      auth: { _id: 'student-id' },
      body: { answers: [{ questionId, answer: 'Yes' }] }
    }, res, vi.fn())
    expect(res.status).toHaveBeenCalledWith(409)
  })

  it('prevents teachers from submitting to their own course activities', async () => {
    const req = {
      activity: {
        _id: 'activity-id',
        course: { _id: 'course-id', instructor: { _id: 'teacher-id' } }
      },
      auth: { _id: 'teacher-id' },
      body: { answers: [] }
    }
    const res = responseMock()

    await activityCtrl.submit(req, res, vi.fn())

    expect(res.status).toHaveBeenCalledWith(403)
    expect(ActivitySubmission.findOne).not.toHaveBeenCalled()
  })
})
