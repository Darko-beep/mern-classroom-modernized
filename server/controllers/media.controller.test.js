import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/course.model', () => ({
  default: { findById: vi.fn() }
}))
vi.mock('../models/enrollment.model', () => ({
  default: { exists: vi.fn() }
}))
vi.mock('../models/media.model', () => ({
  default: { findById: vi.fn() }
}))

import Course from '../models/course.model'
import Enrollment from '../models/enrollment.model'
import Media from '../models/media.model'
import mediaCtrl from './media.controller'

const responseMock = () => {
  const res = {
    status: vi.fn(() => res),
    json: vi.fn(() => res),
    set: vi.fn(() => res),
    sendFile: vi.fn()
  }
  return res
}

const requestFor = (userId, role) => ({
  params: { mediaId: '507f1f77bcf86cd799439011' },
  auth: { _id: userId },
  accountRole: role
})

describe('uploaded lesson media access', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Media.findById.mockResolvedValue({
      fileName: 'c5a1f8d0-2d53-4a33-8316-aab521d404a4.mp4',
      mimeType: 'video/mp4',
      course: 'course-id'
    })
    Course.findById.mockReturnValue({
      select: vi.fn().mockResolvedValue({
        instructor: 'teacher-id',
        published: true
      })
    })
  })

  it('streams a video to an enrolled student', async () => {
    Enrollment.exists.mockResolvedValue({ _id: 'enrollment-id' })
    const res = responseMock()

    await mediaCtrl.stream(requestFor('student-id', 'student'), res, vi.fn())

    expect(res.set).toHaveBeenCalledWith(expect.objectContaining({
      'Content-Type': 'video/mp4',
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, no-store'
    }))
    expect(res.sendFile).toHaveBeenCalledWith(
      expect.stringContaining('c5a1f8d0-2d53-4a33-8316-aab521d404a4.mp4'),
      expect.any(Function)
    )
  })

  it('does not reveal a video to a student who is not enrolled', async () => {
    Enrollment.exists.mockResolvedValue(null)
    const res = responseMock()

    await mediaCtrl.stream(requestFor('other-student', 'student'), res, vi.fn())

    expect(res.status).toHaveBeenCalledWith(404)
    expect(res.json).toHaveBeenCalledWith({ error: 'Media not found' })
    expect(res.sendFile).not.toHaveBeenCalled()
  })

  it('allows the course teacher to stream without an enrollment record', async () => {
    const res = responseMock()

    await mediaCtrl.stream(requestFor('teacher-id', 'teacher'), res, vi.fn())

    expect(Enrollment.exists).not.toHaveBeenCalled()
    expect(res.sendFile).toHaveBeenCalled()
  })
})
