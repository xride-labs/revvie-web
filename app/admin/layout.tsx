import type { Metadata } from 'next'
import { headers } from 'next/headers'

import { AdminLayout } from '@/components/admin/admin-layout'
import { AdminNoAccess } from '@/components/admin/admin-no-access'
import { getSession } from '@/core/auth/session'
import { isConsoleAdmin } from '@/features/admin/access'
import { consumerOriginFromHeaders } from '@/features/admin/consumer-url'

import { AdminLoginView } from './_components/admin-login-view'

export const metadata: Metadata = {
  title: 'Admin console',
  robots: { index: false, follow: false },
}

/**
 * Server-side gate for the whole admin console (the client shell is only UX).
 *
 * - No session: the sign-in view on every path. `proxy.ts` only checks that a session cookie
 *   exists, so a revoked or expired cookie still reaches sub-routes, whose client pages need
 *   the shell (useAdminViewer) and must not render without it.
 * - Signed in without Admin/Co-admin: a quiet "no access" screen, no admin payload.
 * - Admin/Co-admin: the shell, with the viewer resolved here.
 */
export default async function AdminRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()
  if (!session) return <AdminLoginView />

  const { user } = session
  // On admin.* every path is rewritten under /admin, so consumer links need an absolute origin.
  const consumerOrigin = consumerOriginFromHeaders(await headers())
  if (!isConsoleAdmin(user.roles)) {
    return (
      <AdminNoAccess
        account={user.email ?? user.name}
        roles={user.roles}
        consumerOrigin={consumerOrigin}
      />
    )
  }

  return (
    <AdminLayout
      consumerOrigin={consumerOrigin}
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
