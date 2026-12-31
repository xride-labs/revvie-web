import { render, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ContinuePage from '@/app/(auth)/continue/page'

const { replace, me, mine } = vi.hoisted(() => ({
  replace: vi.fn(),
  me: vi.fn(),
  mine: vi.fn(),
}))

vi.mock('next/navigation', () => ({ useRouter: () => router }))
const router = { replace }
vi.mock('@/features/user/api', () => ({ useLazyGetMyProfileQuery: () => [me] }))
vi.mock('@/features/business/api', () => ({ useLazyGetMyBusinessesQuery: () => [mine] }))

const answer = (value: unknown) => ({ unwrap: () => Promise.resolve(value) })

describe('sign-in hand-off', () => {
  beforeEach(() => {
    replace.mockReset()
    me.mockReset().mockReturnValue(answer({ user: { roles: ['USER'] } }))
    mine.mockReset().mockReturnValue(answer([]))
  })

  it('sends a teammate with no brand role to the brand portal', async () => {
    mine.mockReturnValue(answer([{ id: 'b1' }]))
    render(<ContinuePage />)
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/brand/dashboard'))
  })

  it('sends a rider on no team to /home', async () => {
    render(<ContinuePage />)
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/home'))
  })

  it('does not ask for businesses when the role already names a console', async () => {
    me.mockReturnValue(answer({ user: { roles: ['CLUB_OWNER'] } }))
    render(<ContinuePage />)
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/home'))
    expect(mine).not.toHaveBeenCalled()
  })
})
