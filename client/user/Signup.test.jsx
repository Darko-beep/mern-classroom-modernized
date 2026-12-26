import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import Signup from './Signup'

describe('Signup', () => {
  it('renders the account creation form', () => {
    render(
      <MemoryRouter>
        <Signup />
      </MemoryRouter>
    )

    expect(screen.getByRole('heading', { name: 'Create your classroom account' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create account' })).toBeInTheDocument()
    expect(screen.getByLabelText('Contact phone')).toBeInTheDocument()
    expect(screen.getByLabelText('About me')).toBeInTheDocument()
    expect(screen.getByText(/Private to you/)).toBeInTheDocument()
  })
})
