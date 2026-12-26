import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import auth from '../auth/auth-helper'
import { read } from './api-user'
import Profile from './Profile'

vi.mock('../auth/auth-helper', () => ({
  default: { isAuthenticated: vi.fn() }
}))

vi.mock('./api-user', () => ({
  read: vi.fn()
}))

const profile = {
  _id: 'user-1',
  name: 'Alex Student',
  email: 'alex@example.com',
  phone: '+1 555 123 4567',
  about: 'Curious learner.',
  created: '2024-01-15T00:00:00.000Z'
}

const renderProfile = () => render(
  <MemoryRouter>
    <Profile match={{ params: { userId: 'user-1' } }} />
  </MemoryRouter>
)

describe('Profile', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  beforeEach(() => {
    vi.mocked(read).mockResolvedValue(profile)
  })

  it('shows phone and profile controls to the profile owner', async () => {
    vi.mocked(auth.isAuthenticated).mockReturnValue({ user: { _id: 'user-1' } })
    renderProfile()

    expect(await screen.findByText('+1 555 123 4567')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit profile' })).toBeInTheDocument()
    expect(screen.getByText('Curious learner.')).toBeInTheDocument()
  })

  it('hides the phone and profile controls from other users', async () => {
    vi.mocked(auth.isAuthenticated).mockReturnValue({ user: { _id: 'user-2' } })
    renderProfile()

    expect(await screen.findByText('Curious learner.')).toBeInTheDocument()
    expect(screen.queryByText('+1 555 123 4567')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit profile' })).not.toBeInTheDocument()
  })
})
