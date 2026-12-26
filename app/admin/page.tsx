import { getSession } from '@/core/auth/session'
import { isConsoleAdmin, isSuperAdmin } from '@/features/admin/access'
import {
  getApprovals,
  getClubs,
  getListings,
  getReports,
  getRides,
  getStats,
  getUsers,
  getWeeklyActivity,
} from '@/features/admin/server'

import { AdminDashboardView } from './_components/dashboard-view'
import { AdminLoginView } from './_components/admin-login-view'
import { loadDashboard } from './_lib/dashboard-data'

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>
}) {
  const session = await getSession()
  if (!session || !isConsoleAdmin(session.user.roles)) {
    // Signed-in non-admins never get here (the layout shows the no-access screen).
    return <AdminLoginView />
  }

  const { range } = await searchParams
  const days = range === '7' ? 7 : 30

  const data = await loadDashboard(
    {
      getStats,
      getWeeklyActivity,
      getUsers,
      getClubs,
      getRides,
      getListings,
      getReports,
      getApprovals,
    },
    { isSuperAdmin: isSuperAdmin(session.user.roles), days },
  )

  return <AdminDashboardView data={data} range={days === 7 ? '7' : '30'} />
}
