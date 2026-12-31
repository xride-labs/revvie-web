import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { InviteMemberDialog } from './invite-member-dialog'

const invite = vi.hoisted(() => vi.fn())
vi.mock('@/features/business/api', () => ({
  useInviteTeamMemberMutation: () => [invite, { isLoading: false }],
}))
vi.mock('@/components/brand/notify', () => ({
  toastFailure: vi.fn(),
  toastSuccess: vi.fn(),
}))

describe('adding a team member', () => {
  it('sends the email in lower case, which is how accounts are stored', async () => {
    invite.mockReturnValue({ unwrap: () => Promise.resolve({}) })
    render(<InviteMemberDialog open onOpenChange={vi.fn()} businessId="b1" roles={[]} />)
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: '  Asha@Example.com ' },
    })
    fireEvent.click(screen.getByRole('button', { name: /add member/i }))
    await waitFor(() =>
      expect(invite).toHaveBeenCalledWith({
        businessId: 'b1',
        data: { email: 'asha@example.com', role: 'MEMBER' },
      }),
    )
  })
})
