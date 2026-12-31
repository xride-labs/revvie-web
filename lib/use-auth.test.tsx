import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuth } from './use-auth'

const session = vi.hoisted(() => ({ current: {} as Record<string, unknown> }))
const profile = vi.hoisted(() => ({ current: {} as Record<string, unknown> }))

vi.mock('@/lib/auth-client', () => ({ useSession: () => session.current }))
vi.mock('@/features/user/api', () => ({ useGetMyProfileQuery: () => profile.current }))

const refetchSession = vi.fn()
const refetchProfile = vi.fn()

beforeEach(() => {
  refetchSession.mockReset()
  refetchProfile.mockReset()
  session.current = { data: null, isPending: false, error: null, refetch: refetchSession }
  profile.current = { data: undefined, isLoading: false, isError: false, refetch: refetchProfile }
})

describe('useAuth when the server cannot be reached', () => {
  it('reports a failed session fetch and retries the session', () => {
    session.current.error = { status: 502 }
    const { result } = renderHook(() => useAuth())

    expect(result.current.loadError).toEqual({ status: 502 })
    result.current.retry()
    expect(refetchSession).toHaveBeenCalled()
    expect(refetchProfile).not.toHaveBeenCalled()
  })

  it('treats a 401 as signed out, not as a failure', () => {
    session.current.error = { status: 401 }
    const { result } = renderHook(() => useAuth())

    expect(result.current.loadError).toBeNull()
    expect(result.current.hasSession).toBe(false)
  })

  it('reports a failed profile fetch for a signed-in rider and retries the profile', () => {
    session.current.data = { user: { id: 'u1' } }
    profile.current = { ...profile.current, isError: true, error: { status: 502 } }
    const { result } = renderHook(() => useAuth())

    expect(result.current.loadError).toEqual({ status: 502 })
    result.current.retry()
    expect(refetchProfile).toHaveBeenCalled()
    expect(refetchSession).not.toHaveBeenCalled()
  })
})
