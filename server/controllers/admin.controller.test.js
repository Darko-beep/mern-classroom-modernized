import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/enrollment.model', () => ({
  default: { find: vi.fn() }
}))
vi.mock('../models/user.model', () => ({
  default: { find: vi.fn(), findById: vi.fn() }
}))

import Enrollment from '../models/enrollment.model'
import User from '../models/user.model'
import adminCtrl from './admin.controller'

const responseMock = () => {
  const response = {
    json: vi.fn((value) => value),
    status: vi.fn(() => response)
  }
  return response
}

describe('admin study overview', () => {
  beforeEach(() => vi.clearAllMocks())

  it('summarizes learner progress and marks the configured administrator', async () => {
    const users = [
      { _id: 'admin-id', name: 'Admin', email: 'admin@example.com', educator: false },
      { _id: 'student-id', name: 'Student', email: 'student@example.com', educator: false }
    ]
    const enrollments = [{
      _id: 'enrollment-id',
      student: { _id: 'student-id', name: 'Student' },
      course: { _id: 'course-id', name: 'Biology', instructor: { name: 'Teacher' } },
      lessonStatus: [{ complete: true }, { complete: false }],
      enrolled: new Date('2026-01-01')
    }]
    User.find.mockReturnValue({
      select: () => ({ sort: () => Promise.resolve(users) })
    })
    Enrollment.find.mockReturnValue({
      select: () => ({
        populate: () => ({
          populate: () => ({
            sort: () => Promise.resolve(enrollments)
          })
        })
      })
    })
    const res = responseMock()

    await adminCtrl.studies({ adminUserId: 'admin-id' }, res)

    const result = res.json.mock.calls[0][0]
    expect(result.users[0].admin).toBe(true)
    expect(result.enrollments[0]).toMatchObject({
      completedLessons: 1,
      totalLessons: 2,
      progressPercent: 50
    })
  })
})
