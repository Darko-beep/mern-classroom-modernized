import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { requestPasswordReset, resetPassword } from './api-auth'
import ForgotPassword from './ForgotPassword'
import ResetPassword from './ResetPassword'

vi.mock('./api-auth', () => ({
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn()
}))

vi.mock('./auth-helper', () => ({
  default: { clearLocalSession: vi.fn() }
}))

describe('password recovery screens', () => {
  afterEach(() => cleanup())
  beforeEach(() => vi.clearAllMocks())

  it('confirms a reset request without exposing whether the email is registered', async () => {
    vi.mocked(requestPasswordReset).mockResolvedValue({
      message: 'If that email belongs to an account, a reset link will arrive shortly.'
    })
    render(
      <MemoryRouter>
        <ForgotPassword location={{ search: '?role=teacher' }} />
      </MemoryRouter>
    )

    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: 'teacher@example.com' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send me a reset link' }))

    expect(await screen.findByRole('status')).toHaveTextContent(/If that email belongs to an account/)
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute(
      'href',
      '/teacher/signin'
    )
  })

  it('requires matching passwords and confirms a successful reset', async () => {
    vi.mocked(resetPassword).mockResolvedValue({ message: 'Your password has been updated.' })
    render(
      <MemoryRouter>
        <ResetPassword location={{ hash: '#token=valid-reset-token' }} />
      </MemoryRouter>
    )

    fireEvent.change(screen.getByLabelText(/New password/), {
      target: { value: 'new-classroom-pass' }
    })
    fireEvent.change(screen.getByLabelText(/Type it again/), {
      target: { value: 'different-pass' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save new password' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/don’t match/)
    expect(resetPassword).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(/Type it again/), {
      target: { value: 'new-classroom-pass' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save new password' }))

    await waitFor(() => expect(resetPassword).toHaveBeenCalledWith({
      token: 'valid-reset-token',
      password: 'new-classroom-pass'
    }))
    expect(await screen.findByRole('status')).toHaveTextContent(/Your password is updated/)
  })
})
