import type {
  AdminReportRecord,
  AdminStats,
  AdminUserRecord,
  AdminWeeklyActivity,
} from '@/entities/admin/model'

/**
 * Dashboard loading, split per card so one failing endpoint never takes the page down
 * (G-A2: `GET /admin/stats` is super-admin only, so a co-admin used to hit the error
 * boundary). Each section settles on its own into `Loaded<T>`.
 *
 * Totals are always real:
 * - super admins: `GET /admin/stats`
 * - co-admins: the list endpoints' `pagination.total` (one row each), which needs only
 *   `requireAdmin`. Stats that exist only in `/admin/stats` (role and ride-status
 *   breakdowns, active rides) are not shown to them rather than guessed.
 */

export type Loaded<T> =
  | { ok: true; data: T }
  | { ok: false; error: { status?: number; message: string; correlationId?: string } }

export async function settle<T>(promise: Promise<T>): Promise<Loaded<T>> {
  try {
    return { ok: true, data: await promise }
  } catch (err) {
    const e = (err ?? {}) as { status?: unknown; message?: unknown; correlationId?: unknown }
    return {
      ok: false,
      error: {
        status: typeof e.status === 'number' ? e.status : undefined,
        message: typeof e.message === 'string' ? e.message : 'Request failed',
        correlationId: typeof e.correlationId === 'string' ? e.correlationId : undefined,
      },
    }
  }
}

export interface DashboardTotals {
  users: number | null
  clubs: number | null
  rides: number | null
  listings: number | null
  pendingReports: number | null
  /** Only from /admin/stats (super admins). */
  newUsersLast7Days: number | null
  newRidesLast7Days: number | null
  verifiedClubs: number | null
  activeRides: number | null
  highPriorityReports: number | null
}

export interface PendingApprovals {
  clubs: number
  clubRequests: number
  rideRequests: number
  /** The approvals endpoint returns at most 100 of each kind. */
  capped: boolean
}

export interface DashboardData {
  isSuperAdmin: boolean
  totals: Loaded<DashboardTotals>
  breakdown: Loaded<AdminStats['breakdown']> | null
  activity: Loaded<AdminWeeklyActivity>
  recentUsers: Loaded<AdminUserRecord[]>
  pendingReports: Loaded<{ items: AdminReportRecord[]; total: number }>
  approvals: Loaded<PendingApprovals>
}

interface Paged<T> {
  items: T[]
  pagination: { total: number }
}

export interface DashboardFetchers {
  getStats: () => Promise<AdminStats>
  getWeeklyActivity: (days: number) => Promise<AdminWeeklyActivity>
  getUsers: (q: { limit: number }) => Promise<Paged<AdminUserRecord>>
  getClubs: (q: { limit: number }) => Promise<Paged<unknown>>
  getRides: (q: { limit: number }) => Promise<Paged<unknown>>
  getListings: (q: { limit: number }) => Promise<Paged<unknown>>
  getReports: (q: { status: string; limit: number }) => Promise<Paged<AdminReportRecord>>
  getApprovals: () => Promise<{
    pendingClubs: unknown[]
    pendingClubRequests: unknown[]
    pendingRideRequests: unknown[]
  }>
}

const APPROVALS_CAP = 100

export async function loadDashboard(
  f: DashboardFetchers,
  { isSuperAdmin, days }: { isSuperAdmin: boolean; days: number },
): Promise<DashboardData> {
  const statsP = isSuperAdmin ? settle(f.getStats()) : null
  const recentUsersP = settle(f.getUsers({ limit: 5 }))
  const reportsP = settle(f.getReports({ status: 'pending', limit: 4 }))
  const [stats, activity, recentUsers, reports, approvals, coTotals] = await Promise.all([
    statsP,
    settle(f.getWeeklyActivity(days)),
    recentUsersP,
    reportsP,
    settle(f.getApprovals()),
    isSuperAdmin
      ? null
      : Promise.all([
          settle(f.getClubs({ limit: 1 })),
          settle(f.getRides({ limit: 1 })),
          settle(f.getListings({ limit: 1 })),
        ]),
  ])

  let totals: Loaded<DashboardTotals>
  if (stats) {
    totals = stats.ok
      ? {
          ok: true,
          data: {
            users: stats.data.overview.totalUsers,
            clubs: stats.data.overview.totalClubs,
            rides: stats.data.overview.totalRides,
            listings: stats.data.overview.totalListings,
            pendingReports: stats.data.overview.pendingReports,
            newUsersLast7Days: stats.data.recent.newUsersLast7Days,
            newRidesLast7Days: stats.data.recent.newRidesLast7Days,
            verifiedClubs: stats.data.overview.verifiedClubs,
            activeRides: stats.data.overview.activeRides,
            highPriorityReports: stats.data.overview.highPriorityReports,
          },
        }
      : stats
  } else {
    const [clubs, rides, listings] = coTotals ?? []
    const total = (r: Loaded<Paged<unknown>> | Loaded<Paged<AdminUserRecord>> | undefined) =>
      r && r.ok ? r.data.pagination.total : null
    const reportsTotal = reports.ok ? reports.data.pagination.total : null
    const values = {
      users: total(recentUsers),
      clubs: total(clubs),
      rides: total(rides),
      listings: total(listings),
      pendingReports: reportsTotal,
    }
    const firstError = [recentUsers, clubs, rides, listings, reports].find(
      (r): r is Extract<Loaded<unknown>, { ok: false }> => !!r && !r.ok,
    )
    totals =
      Object.values(values).every((v) => v === null) && firstError
        ? firstError
        : {
            ok: true,
            data: {
              ...values,
              newUsersLast7Days: null,
              newRidesLast7Days: null,
              verifiedClubs: null,
              activeRides: null,
              highPriorityReports: null,
            },
          }
  }

  return {
    isSuperAdmin,
    totals,
    breakdown: stats ? (stats.ok ? { ok: true, data: stats.data.breakdown } : stats) : null,
    activity,
    recentUsers: recentUsers.ok ? { ok: true, data: recentUsers.data.items } : recentUsers,
    pendingReports: reports.ok
      ? { ok: true, data: { items: reports.data.items, total: reports.data.pagination.total } }
      : reports,
    approvals: approvals.ok
      ? {
          ok: true,
          data: {
            clubs: approvals.data.pendingClubs.length,
            clubRequests: approvals.data.pendingClubRequests.length,
            rideRequests: approvals.data.pendingRideRequests.length,
            capped: [
              approvals.data.pendingClubs,
              approvals.data.pendingClubRequests,
              approvals.data.pendingRideRequests,
            ].some((a) => a.length >= APPROVALS_CAP),
          },
        }
      : approvals,
  }
}
