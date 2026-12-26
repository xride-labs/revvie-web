import { describe, expect, it, vi } from 'vitest'

import { loadDashboard, settle, type DashboardFetchers } from './dashboard-data'

const page = (total: number, items: unknown[] = []) => ({
  items,
  pagination: { total, page: 1, limit: 1, totalPages: total },
})

function fetchers(overrides: Partial<DashboardFetchers> = {}): DashboardFetchers {
  return {
    getStats: vi.fn(async () => ({
      overview: {
        totalUsers: 900,
        totalRides: 400,
        totalClubs: 30,
        totalListings: 12,
        activeRides: 2,
        completedRides: 300,
        verifiedClubs: 20,
        pendingReports: 3,
        highPriorityReports: 1,
      },
      recent: { newUsersLast7Days: 15, newRidesLast7Days: 9, reportsLast7Days: 2 },
      breakdown: { usersByRole: { RIDER: 880 }, ridesByStatus: { COMPLETED: 300 } },
    })),
    getWeeklyActivity: vi.fn(async (days: number) => ({ days, activity: [] })),
    getUsers: vi.fn(async () => page(901, [])),
    getClubs: vi.fn(async () => page(31)),
    getRides: vi.fn(async () => page(401)),
    getListings: vi.fn(async () => page(13)),
    getReports: vi.fn(async () => page(4, [])),
    getApprovals: vi.fn(async () => ({
      pendingClubs: [1, 2],
      pendingClubRequests: [],
      pendingRideRequests: Array.from({ length: 100 }, (_, i) => i),
    })),
    ...overrides,
  } as DashboardFetchers
}

describe('settle', () => {
  it('keeps status, message and correlation id of a failure', async () => {
    const res = await settle(
      Promise.reject(Object.assign(new Error('Forbidden'), { status: 403, correlationId: 'c1' })),
    )
    expect(res).toEqual({
      ok: false,
      error: { status: 403, message: 'Forbidden', correlationId: 'c1' },
    })
  })
})

describe('loadDashboard', () => {
  it('uses /admin/stats totals for super admins', async () => {
    const f = fetchers()
    const data = await loadDashboard(f, { isSuperAdmin: true, days: 30 })
    expect(f.getStats).toHaveBeenCalled()
    expect(f.getClubs).not.toHaveBeenCalled()
    expect(data.totals.ok && data.totals.data.users).toBe(900)
    expect(data.breakdown?.ok).toBe(true)
    expect(f.getWeeklyActivity).toHaveBeenCalledWith(30)
  })

  it('never calls the super-only stats endpoint for co-admins and uses list totals', async () => {
    const f = fetchers()
    const data = await loadDashboard(f, { isSuperAdmin: false, days: 7 })
    expect(f.getStats).not.toHaveBeenCalled()
    expect(data.breakdown).toBeNull()
    expect(data.totals.ok && data.totals.data).toMatchObject({
      users: 901,
      clubs: 31,
      rides: 401,
      listings: 13,
      pendingReports: 4,
      activeRides: null,
    })
  })

  it('isolates failures to their own card', async () => {
    const f = fetchers({
      getWeeklyActivity: vi.fn(async () => {
        throw Object.assign(new Error('boom'), { status: 500 })
      }),
      getClubs: vi.fn(async () => {
        throw new Error('nope')
      }),
    })
    const data = await loadDashboard(f, { isSuperAdmin: false, days: 7 })
    expect(data.activity.ok).toBe(false)
    expect(data.recentUsers.ok).toBe(true)
    expect(data.totals.ok && data.totals.data.clubs).toBeNull()
    expect(data.totals.ok && data.totals.data.users).toBe(901)
  })

  it('flags approvals that hit the 100-row cap', async () => {
    const data = await loadDashboard(fetchers(), { isSuperAdmin: true, days: 7 })
    expect(data.approvals.ok && data.approvals.data).toEqual({
      clubs: 2,
      clubRequests: 0,
      rideRequests: 100,
      capped: true,
    })
  })

  it('reports the stats error when a super admin cannot load totals', async () => {
    const f = fetchers({
      getStats: vi.fn(async () => {
        throw Object.assign(new Error('down'), { status: 503 })
      }),
    })
    const data = await loadDashboard(f, { isSuperAdmin: true, days: 7 })
    expect(data.totals.ok).toBe(false)
    expect(data.breakdown?.ok).toBe(false)
    expect(data.pendingReports.ok).toBe(true)
  })
})
