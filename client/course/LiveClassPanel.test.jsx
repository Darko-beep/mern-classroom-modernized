import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./api-live-class', () => ({
  createLiveClass: vi.fn(),
  getLiveClassJoinToken: vi.fn(),
  listLiveClassAttendance: vi.fn(),
  listLiveClasses: vi.fn()
}))

import { listLiveClasses } from './api-live-class'
import LiveClassPanel from './LiveClassPanel'

describe('LiveClassPanel', () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    sessionStorage.setItem('jwt', JSON.stringify({
      user: { _id: 'account-id' }
    }))
    listLiveClasses.mockResolvedValue([])
    vi.clearAllMocks()
  })

  it('allows the course teacher to schedule a live class', async () => {
    render(<LiveClassPanel courseId="course-id" isTeacher />)

    expect(await screen.findByRole('button', { name: 'Schedule live class' })).toBeInTheDocument()
  })

  it('does not offer scheduling controls to enrolled students', async () => {
    render(<LiveClassPanel courseId="course-id" isTeacher={false} />)

    expect(await screen.findByText('There are no live classes scheduled for this course.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Schedule live class' })).not.toBeInTheDocument()
  })
})
