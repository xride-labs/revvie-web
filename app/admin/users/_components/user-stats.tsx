'use client'

import { StatStrip } from '@/components/patterns'
import { useGetUsersQuery } from '@/features/admin/api'

/**
 * Platform-wide account totals from `pagination.total` of three one-row queries, so the
 * numbers never depend on the page or filters on screen. Status is the backend's
 * active/pending, which is email verification.
 */
export function UserStats() {
  const all = useGetUsersQuery({ limit: 1 })
  const active = useGetUsersQuery({ limit: 1, status: 'active' })
  const pending = useGetUsersQuery({ limit: 1, status: 'pending' })
  const total = (q: typeof all) => (q.isError ? null : q.data?.pagination.total)

  return (
    <section aria-label="Account totals">
      <StatStrip
        items={[
          { key: 'all', label: 'Accounts', value: total(all), loading: all.isLoading, qualifier: 'All users' },
          {
            key: 'active',
            label: 'Active',
            value: total(active),
            loading: active.isLoading,
            qualifier: 'Email verified',
          },
          {
            key: 'pending',
            label: 'Pending',
            value: total(pending),
            loading: pending.isLoading,
            qualifier: 'Email not verified',
          },
        ]}
      />
    </section>
  )
}
