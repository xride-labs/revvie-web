import { redirect } from 'next/navigation'

import { getSession } from '@/core/auth/session'
import { isConsoleAdmin } from '@/features/admin/access'

import { AdminLoginView } from '../_components/admin-login-view'

export default async function AdminLoginPage() {
  const session = await getSession()
  // Already an admin: the sign-in form would only be noise inside the console shell.
  if (session && isConsoleAdmin(session.user.roles)) redirect('/admin')
  return <AdminLoginView />
}
