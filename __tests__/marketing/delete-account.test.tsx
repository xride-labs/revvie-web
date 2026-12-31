import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  session: { data: null as unknown, isPending: false, error: null as unknown },
  unwrap: vi.fn(),
  deleteAccount: vi.fn(),
  signOutAndReset: vi.fn(),
}))

vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ ...mocks.session, refetch: vi.fn() }),
}))
vi.mock('@/features/account/api', () => ({
  useDeleteAccountMutation: () => [mocks.deleteAccount, { isLoading: false }],
}))
vi.mock('@/lib/sign-out', () => ({ signOutAndReset: mocks.signOutAndReset }))

import DeleteAccountPage from '@/app/(company)/delete-account/page'
import { PublicFooter } from '@/components/public/public-footer'

const SIGNED_IN = {
  user: { email: 'rider@example.com', createdAt: '2026-10-05T06:00:00.000Z' },
}

beforeEach(() => {
  mocks.session = { data: null, isPending: false, error: null }
  mocks.unwrap.mockReset().mockResolvedValue(undefined)
  mocks.deleteAccount.mockReset().mockImplementation(() => ({ unwrap: mocks.unwrap }))
  mocks.signOutAndReset.mockReset()
})

/** Opens the confirm dialog, types the word and confirms. */
function confirmDeletion() {
  fireEvent.click(screen.getByRole('button', { name: /delete my account/i }))
  const dialog = screen.getByRole('dialog')
  const confirm = within(dialog).getByRole('button', { name: /delete forever/i })
  expect(confirm).toBeDisabled()
  fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'DELETE' } })
  expect(confirm).toBeEnabled()
  fireEvent.click(confirm)
}

describe('delete account page', () => {
  it('names the app and developer, and works without an account session', () => {
    const { container } = render(<DeleteAccountPage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Delete your Revvie account',
    )
    const text = container.textContent ?? ''
    expect(text).toContain('XRide Labs')
    expect(text).toMatch(/within 30 days/i)
    expect(text).toMatch(/backups are kept for up to 9 weeks/i)
    expect(text).toMatch(/not removed with it/i)
    expect(text).not.toMatch(/\+91|\b[6-9]\d{9}\b|\bTBD\b|\bTODO\b/)
    const hrefs = Array.from(container.querySelectorAll('a')).map((a) =>
      a.getAttribute('href'),
    )
    expect(hrefs).toContain('/login?next=/delete-account')
    expect(hrefs).toContain('mailto:hello@xride-labs.in?subject=Delete%20my%20account')
    expect(hrefs).toContain('mailto:hello@xride-labs.in?subject=Grievance')
    expect(screen.queryByRole('button', { name: /delete my account/i })).toBeNull()
  })

  it('says it is still checking while the session loads', () => {
    mocks.session = { data: null, isPending: true, error: null }
    render(<DeleteAccountPage />)
    expect(screen.getByRole('status')).toHaveTextContent(/checking/i)
    expect(screen.queryByRole('link', { name: /sign in to delete/i })).toBeNull()
  })

  it('shows which account is signed in and deletes only after DELETE is typed', async () => {
    mocks.session = { data: SIGNED_IN, isPending: false, error: null }
    const { container } = render(<DeleteAccountPage />)
    expect(container.textContent).toContain('rider@example.com')
    expect(container.textContent).toContain('5 October 2026')

    confirmDeletion()

    await waitFor(() =>
      expect(mocks.signOutAndReset).toHaveBeenCalledWith(
        '/delete-account',
        'Your account was deleted',
      ),
    )
    expect(mocks.deleteAccount).toHaveBeenCalledTimes(1)
  })

  it('shows why the server refused, and keeps the rider signed in', async () => {
    mocks.session = { data: SIGNED_IN, isPending: false, error: null }
    mocks.unwrap.mockRejectedValue({
      status: 409,
      message: 'Your club Night Owls still has other members.',
    })
    render(<DeleteAccountPage />)

    confirmDeletion()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your account was not deleted. Your club Night Owls still has other members.',
    )
    expect(mocks.signOutAndReset).not.toHaveBeenCalled()
  })

  it('is linked from the public footer, with the child safety standards', () => {
    render(<PublicFooter />)
    expect(screen.getByRole('link', { name: 'Delete account' })).toHaveAttribute(
      'href',
      '/delete-account',
    )
    expect(screen.getByRole('link', { name: 'Child safety' })).toHaveAttribute(
      'href',
      '/child-safety',
    )
  })
})
