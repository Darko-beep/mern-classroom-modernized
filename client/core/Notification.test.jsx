import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Notification from './Notification'

describe('Notification', () => {
  it('announces errors accessibly and supports dismissal', async () => {
    const onClose = vi.fn()
    render(<Notification message="Unable to save your course." onClose={onClose} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Something needs attention')
    expect(screen.getByRole('alert')).toHaveTextContent('Unable to save your course.')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('uses a polite status announcement for success messages', async () => {
    render(<Notification message="Your changes are saved." severity="success" onClose={() => {}} />)

    expect(await screen.findByRole('status')).toHaveTextContent('All set')
    expect(screen.getByRole('status')).toHaveTextContent('Your changes are saved.')
  })
})
