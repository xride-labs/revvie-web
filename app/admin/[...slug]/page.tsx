import { notFound } from 'next/navigation'

/**
 * Any /admin/* path without a route (including admin.* host paths the proxy rewrites under
 * /admin) renders app/admin/not-found.tsx inside the admin shell, not the root 404.
 */
export default function AdminCatchAll(): never {
  notFound()
}
