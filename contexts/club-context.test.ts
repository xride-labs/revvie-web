import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  ClubProvider,
  isManagerListRole,
  otherManagedClubs,
  pickDefaultClubId,
  useClubContext,
} from './club-context'

vi.mock('@/features/clubs/api', () => ({
  useGetMyClubsQuery: () => ({
    data: {
      items: [
        { id: 'first', name: 'First', role: 'FOUNDER' },
        { id: 'second', name: 'Second', role: 'FOUNDER' },
      ],
    },
  }),
  useGetClubQuery: () => ({ data: undefined }),
}))
vi.mock('./tenant-context', () => ({ useTenantContext: () => ({ type: 'ROOT' }) }))

const clubs = [
  { id: 'b', name: 'Rides with', role: 'MEMBER' },
  { id: 'a', name: 'Runs', role: 'FOUNDER' },
  { id: 'c', name: 'Officer at', role: 'officer' },
]

describe('the picked club', () => {
  afterEach(() => window.localStorage.clear())

  it('is still picked after a reload', () => {
    const first = renderHook(() => useClubContext(), { wrapper: ClubProvider })
    expect(first.result.current.club?.id).toBe('first')
    act(() => first.result.current.selectClub('second'))
    first.unmount()

    const reloaded = renderHook(() => useClubContext(), { wrapper: ClubProvider })
    expect(reloaded.result.current.club?.id).toBe('second')
  })

  it('falls back to the default when the remembered club is no longer theirs', () => {
    window.localStorage.setItem('revvie.console.activeClubId', 'gone')
    const view = renderHook(() => useClubContext(), { wrapper: ClubProvider })
    expect(view.result.current.club?.id).toBe('first')
  })
})

describe('active club defaults', () => {
  it('recognises manager list roles only', () => {
    expect(isManagerListRole('FOUNDER')).toBe(true)
    expect(isManagerListRole('Officer')).toBe(true)
    expect(isManagerListRole('MEMBER')).toBe(false)
    expect(isManagerListRole(null)).toBe(false)
  })

  it('defaults to the first managed club, else the first club', () => {
    expect(pickDefaultClubId(clubs)).toBe('a')
    expect(pickDefaultClubId([{ id: 'x', role: 'MEMBER' }])).toBe('x')
    expect(pickDefaultClubId([])).toBeNull()
  })

  it('reads a member by role slug: the list sends the display name ("Club Admin")', () => {
    const rows = [
      { id: 'b', name: 'Rides with', role: 'Club Member', roleDetails: { slug: 'member' } },
      { id: 'a', name: 'Runs', role: 'Club Admin', roleDetails: { slug: 'admin' } },
    ]
    expect(pickDefaultClubId(rows)).toBe('a')
    expect(otherManagedClubs(rows, 'b')).toEqual([{ id: 'a', name: 'Runs' }])
  })

  it('offers only the other managed clubs on the no-access screen', () => {
    expect(otherManagedClubs(clubs, 'b')).toEqual([
      { id: 'a', name: 'Runs' },
      { id: 'c', name: 'Officer at' },
    ])
    expect(otherManagedClubs(clubs, 'a')).toEqual([{ id: 'c', name: 'Officer at' }])
  })
})
