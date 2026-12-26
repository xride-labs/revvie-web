import { describe, expect, it } from 'vitest'

import { riderProfileSchema } from './schemas'

describe('riderProfileSchema', () => {
  it('parses a full GET /users/:id/public payload (no { user } envelope)', () => {
    const p = riderProfileSchema.parse({
      id: 'u1',
      name: 'Asha Rao',
      username: 'asha',
      avatar: null,
      coverImage: null,
      bio: 'Weekend tourer',
      location: 'Bengaluru',
      level: 4,
      levelTitle: 'Road Rookie',
      reputationScore: 3,
      activityLevel: 'Regular',
      joinedAt: '2026-08-22T12:41:15.873Z',
      isOwnProfile: false,
      friendshipStatus: null,
      followerCount: 12,
      followingCount: 3,
      isFollowing: true,
      restricted: false,
      stats: { totalRides: 9, totalDistance: 812.4, clubsJoined: 2, badgesEarned: 1 },
      badges: [{ id: 'b1', title: 'First ride', icon: 'flag', category: 'MILESTONE' }],
      bikes: [{ id: 'k1', make: 'Royal Enfield', model: 'Himalayan', year: 2023, type: 'ADVENTURE', isPrimary: true }],
      recentRides: [{ id: 'r1', title: 'Nandi Hills', date: '2026-12-01T00:00:00.000Z', distance: 120, participants: 6 }],
    })
    expect(p.isFollowing).toBe(true)
    expect(p.stats.totalDistance).toBe(812.4)
  })

  it('parses the restricted shape', () => {
    const p = riderProfileSchema.parse({
      id: 'u2',
      name: 'Private Rider',
      username: null,
      avatar: null,
      coverImage: null,
      bio: null,
      location: null,
      reputationScore: 0,
      joinedAt: '2026-08-22T12:41:15.873Z',
      isOwnProfile: false,
      restricted: true,
      restrictedReason: 'private',
      canRequest: true,
      friendshipStatus: null,
      followerCount: 0,
      followingCount: 0,
      isFollowing: false,
      stats: { totalRides: 0, totalDistance: 0, clubsJoined: 0, badgesEarned: 0 },
      badges: [],
      bikes: [],
      recentRides: [],
    })
    expect(p.restricted).toBe(true)
  })
})
