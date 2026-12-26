import { describe, expect, it } from 'vitest'

import { isManagerListRole, otherManagedClubs, pickDefaultClubId } from './club-context'

const clubs = [
  { id: 'b', name: 'Rides with', role: 'MEMBER' },
  { id: 'a', name: 'Runs', role: 'FOUNDER' },
  { id: 'c', name: 'Officer at', role: 'officer' },
]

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

  it('offers only the other managed clubs on the no-access screen', () => {
    expect(otherManagedClubs(clubs, 'b')).toEqual([
      { id: 'a', name: 'Runs' },
      { id: 'c', name: 'Officer at' },
    ])
    expect(otherManagedClubs(clubs, 'a')).toEqual([{ id: 'c', name: 'Officer at' }])
  })
})
