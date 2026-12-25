import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/enrollment.model', () => ({
  default: { exists: vi.fn() }
}))
vi.mock('../models/activity.model', () => ({
  Activity: { findById: vi.fn(), find: vi.fn(), create: vi.fn() },
  ActivitySubmission: {
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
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
    ActivitySubmission.findOneAndUpdate.mockResolvedValue({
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

    expect(ActivitySubmission.findOneAndUpdate.mock.calls[0][1].$set.score).toBe(100)
    expect(res.json.mock.calls[0][0]).not.toHaveProperty('correctAnswer')
    expect(res.json.mock.calls[0][0].score).toBe(100)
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
