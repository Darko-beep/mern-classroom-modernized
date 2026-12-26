import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./api-activity', () => ({
  createActivity: vi.fn(),
  gradeSubmission: vi.fn(),
  listActivities: vi.fn(),
  listSubmissions: vi.fn(),
  readSubmission: vi.fn(),
  submitActivity: vi.fn()
}))

import {
  listActivities,
  listSubmissions,
  readSubmission
} from './api-activity'
import ActivityPanel from './ActivityPanel'

describe('ActivityPanel', () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    sessionStorage.setItem('jwt', JSON.stringify({
      token: 'test-token',
      user: { _id: 'teacher-id' }
    }))
    vi.clearAllMocks()
  })

  it('shows teachers the assessment and resource builder', async () => {
    listActivities.mockResolvedValue([])

    render(<ActivityPanel courseId="course-id" isTeacher />)

    expect(await screen.findByText('Add a quiz, exam, or assignment')).toBeInTheDocument()
    expect(screen.getByText('Optional resources')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create activity' })).toBeInTheDocument()
  })

  it('shows enrolled learners questions without exposing answer keys', async () => {
    listActivities.mockResolvedValue([{
      _id: 'activity-id',
      title: 'Lesson one quiz',
      kind: 'quiz',
      resources: [],
      questions: [{
        _id: 'question-id',
        prompt: 'Select the correct answer.',
        options: ['First choice', 'Second choice']
      }]
    }])
    readSubmission.mockResolvedValue(null)

    render(<ActivityPanel courseId="course-id" isTeacher={false} />)

    expect(await screen.findByText('Lesson one quiz (quiz)')).toBeInTheDocument()
    expect(screen.getByText(/Select the correct answer/)).toBeInTheDocument()
    expect(screen.getByLabelText('First choice')).toBeInTheDocument()
    expect(screen.queryByText('Correct answer')).not.toBeInTheDocument()
    await waitFor(() => expect(listSubmissions).not.toHaveBeenCalled())
  })
})
