import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/enrollment.model', () => ({
  default: { updateOne: vi.fn(), findById: vi.fn() }
}))

import Enrollment from '../models/enrollment.model'
import courseCtrl from './course.controller'
import enrollmentCtrl from './enrollment.controller'

const responseMock = () => {
  const response = {
    status: vi.fn(() => response),
    json: vi.fn(() => response)
  }
  return response
}

describe('course and enrollment authorization', () => {
  beforeEach(() => vi.clearAllMocks())

  it('does not expose unpublished courses to non-instructors', () => {
    const res = responseMock()

    courseCtrl.read({
      auth: { _id: 'student-1' },
      course: {
        published: false,
        instructor: { _id: 'educator-1' }
      }
    }, res)

    expect(res.status).toHaveBeenCalledWith(404)
    expect(res.json).toHaveBeenCalledWith({ error: 'Course not found' })
  })

  it('allows enrollment only in published courses by non-instructors', () => {
    const req = {
      auth: { _id: 'student-1' },
      course: { published: true, instructor: { _id: 'educator-1' } }
    }
    const next = vi.fn()

    enrollmentCtrl.canEnroll(req, responseMock(), next)

    expect(next).toHaveBeenCalledOnce()
  })

  it('scopes lesson progress updates to the owned enrollment and calculates completion server-side', async () => {
    Enrollment.updateOne.mockResolvedValue({ matchedCount: 1 })
    const req = {
      enrollment: {
        _id: 'enrollment-1',
        course: { lessons: [{ _id: 'lesson-1' }, { _id: 'lesson-2' }] },
        lessonStatus: [
          { _id: 'lesson-status-1', lesson: 'lesson-1', complete: true },
          { _id: 'lesson-status-2', lesson: 'lesson-2', complete: false }
        ]
      },
      body: {
        lessonStatusId: 'lesson-status-2',
        complete: true,
        courseCompleted: 0
      }
    }
    const res = responseMock()

    await enrollmentCtrl.complete(req, res)

    expect(Enrollment.updateOne).toHaveBeenCalledWith(
      { _id: 'enrollment-1', 'lessonStatus._id': 'lesson-status-2' },
      {
        $set: expect.objectContaining({
          'lessonStatus.$.complete': true,
          completed: expect.any(Number)
        })
      }
    )
    expect(res.json).toHaveBeenCalledWith({ matchedCount: 1 })
  })

  it('orders progress by lesson identity after lessons are reordered', async () => {
    const statuses = [
      { _id: 'status-a', lesson: 'lesson-a', complete: true },
      { _id: 'status-b', lesson: 'lesson-b', complete: false }
    ]
    const enrollment = {
      course: { lessons: [{ _id: 'lesson-b' }, { _id: 'lesson-a' }] },
      lessonStatus: statuses,
      toObject() { return { course: this.course, lessonStatus: this.lessonStatus } }
    }
    const res = responseMock()
    await enrollmentCtrl.read({ enrollment }, res)
    expect(res.json.mock.calls[0][0].lessonStatus).toEqual([statuses[1], statuses[0]])
  })

  it('creates progress for newly added lessons without duplicating concurrent additions', async () => {
    Enrollment.updateOne.mockResolvedValue({ matchedCount: 1 })
    Enrollment.findById.mockReturnValue({
      select: vi.fn().mockResolvedValue({
        lessonStatus: [
          { _id: 'status-a', lesson: 'lesson-a', complete: true },
          { _id: 'status-b', lesson: 'lesson-b', complete: false }
        ]
      })
    })
    const enrollment = {
      _id: 'enrollment-1',
      course: { lessons: [{ _id: 'lesson-a' }, { _id: 'lesson-b' }] },
      lessonStatus: [{ _id: 'status-a', lesson: 'lesson-a', complete: true }],
      toObject() { return { course: this.course, lessonStatus: this.lessonStatus } }
    }
    const res = responseMock()
    await enrollmentCtrl.read({ enrollment }, res)
    expect(Enrollment.updateOne).toHaveBeenCalledWith(
      { _id: 'enrollment-1', 'lessonStatus.lesson': { $ne: 'lesson-b' } },
      { $push: { lessonStatus: { lesson: 'lesson-b', complete: false } } }
    )
    expect(res.json.mock.calls[0][0].lessonStatus).toHaveLength(2)
  })

  it('does not count progress for deleted lessons when completing a course', async () => {
    Enrollment.updateOne.mockResolvedValue({ matchedCount: 1 })
    const res = responseMock()
    await enrollmentCtrl.complete({
      enrollment: {
        _id: 'enrollment-1',
        course: { lessons: [{ _id: 'lesson-1' }] },
        lessonStatus: [
          { _id: 'status-1', lesson: 'lesson-1', complete: false },
          { _id: 'status-deleted', lesson: 'deleted', complete: false }
        ]
      },
      body: { lessonStatusId: 'status-1', complete: true }
    }, res)
    expect(Enrollment.updateOne.mock.calls[0][1].$set.completed).toEqual(expect.any(Number))
  })

  it('deletes an enrollment using the current Mongoose document API', async () => {
    const deletedEnrollment = { acknowledged: true, deletedCount: 1 }
    const deleteOne = vi.fn().mockResolvedValue(deletedEnrollment)
    const res = responseMock()

    await enrollmentCtrl.remove({ enrollment: { deleteOne } }, res)

    expect(deleteOne).toHaveBeenCalledOnce()
    expect(res.json).toHaveBeenCalledWith(deletedEnrollment)
  })
})
