import type { Metadata } from 'next'

import { AdminLayout } from '@/components/admin/admin-layout'
import { AdminNoAccess } from '@/components/admin/admin-no-access'
import { getSession } from '@/core/auth/session'
import { isConsoleAdmin } from '@/features/admin/access'

export const metadata: Metadata = {
  title: 'Admin console',
  robots: { index: false, follow: false },
}

/**
 * Server-side gate for the whole admin console (the client shell is only UX).
 *
 * - No session: render the page as-is. `/admin` and `/admin/login` show the sign-in view;
 *   `proxy.ts` already sends signed-out visitors on sub-routes to `/admin`.
 * - Signed in without Admin/Co-admin: a quiet "no access" screen, no admin payload.
 * - Admin/Co-admin: the shell, with the viewer resolved here.
 */
export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session) return <>{children}</>

  const { user } = session
  if (!isConsoleAdmin(user.roles)) {
    return <AdminNoAccess account={user.email ?? user.name} roles={user.roles} />
  }

  return (
    <AdminLayout
      viewer={{
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        roles: user.roles,
      }}
    >
      {children}
    </AdminLayout>
  )
}
