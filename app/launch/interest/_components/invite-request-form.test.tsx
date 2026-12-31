import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { InviteRequestForm } from './invite-request-form'

vi.mock('../actions', () => ({
  submitInviteRequest: vi.fn(async () => ({
    status: 'error',
    message: 'Check the highlighted fields.',
    fieldErrors: { email: 'Enter a valid email address, like name@example.com.' },
    values: {
      email: 'nope',
      role: 'club',
      reason: 'Planning and organizing group rides and events',
      bike: 'Cruiser/Bagger',
    },
  })),
}))

describe('InviteRequestForm', () => {
  it('keeps every answer after a failed submit, the two dropdowns included', async () => {
    render(<InviteRequestForm manifest={null} />)

    fireEvent.click(screen.getByRole('button', { name: 'Request an invite' }))
    await screen.findByText('Check the highlighted fields.')

    expect(screen.getByRole('combobox', { name: /use Revvie for most/i })).toHaveTextContent(
      'Planning and organizing group rides and events',
    )
    expect(screen.getByRole('combobox', { name: /what do you ride/i })).toHaveTextContent(
      'Cruiser/Bagger',
    )
    expect(screen.getByRole('radio', { name: /I run a club/i })).toBeChecked()
    expect(screen.getByRole('textbox', { name: /email/i })).toHaveValue('nope')
  })
})
