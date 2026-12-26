import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import Signin from './Signin'

describe('Sign in', () => {
  it('offers a welcoming student sign-in and password recovery path', () => {
    render(
      <MemoryRouter>
        <Signin
          role="student"
          location={{ state: null }}
        />
      </MemoryRouter>
    )

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByLabelText(/Email address/)).toBeRequired()
    expect(screen.getByLabelText(/Password/)).toBeRequired()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute(
      'href',
      '/forgot-password?role=student'
    )
    expect(screen.getByRole('link', { name: 'Create an account' })).toBeInTheDocument()
  })
})
