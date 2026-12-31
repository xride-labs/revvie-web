'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TableCell, TableHead, TableRow } from '@/components/ui/table'
import {
  KeyValueList,
  PageHeader,
  SearchInput,
  StatStrip,
  Toolbar,
} from '@/components/patterns'
import type { AdminNotificationRecord } from '@/entities/admin/model'
import { useGetNotificationsQuery } from '@/features/admin/api'

import { AdminDetailSheet } from '../_components/admin-detail-sheet'
import {
  AdminTableCard,
  ClearFiltersButton,
  RowTitleButton,
} from '../_components/admin-table-card'
import { PAGE_SIZE, formatDateTime, humanize, totalOf } from '../_lib/moderation'
import { useUrlSearch } from '../_lib/use-url-search'
import {
  FILTERABLE_NOTIFICATION_TYPES,
  deliveryLabel,
  notificationTypeLabel,
} from './_lib/notification-types'

const COLUMNS = 6

/** Platform totals (one-row queries on the same endpoint), never counted from this page. */
function NotificationTotals() {
  const all = useGetNotificationsQuery({ limit: 1 })
  const unread = useGetNotificationsQuery({ limit: 1, unreadOnly: true })
  return (
    <section aria-label="Notification totals">
      <StatStrip
        items={[
          {
            key: 'all',
            label: 'Notifications sent',
            value: totalOf(all),
            loading: all.isLoading,
            qualifier: 'All time',
          },
          {
            key: 'unread',
            label: 'Not read yet',
            value: totalOf(unread),
            loading: unread.isLoading,
          },
        ]}
      />
    </section>
  )
}

/**
 * Notification log (`GET /admin/notifications`): what the platform sent to riders, newest
 * first. Read-only on purpose: the backend has no send or broadcast endpoint, so this page
 * offers none (G-A17).
 */
export default function AdminNotificationLogPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useUrlSearch(() => setPage(1))
  const [type, setType] = useState<string>('all')
  const [readState, setReadState] = useState<'all' | 'unread'>('all')
  const [selected, setSelected] = useState<AdminNotificationRecord | null>(null)

  const query = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(type !== 'all' ? { type } : {}),
      ...(readState === 'unread' ? { unreadOnly: true } : {}),
    }),
    [page, search, type, readState],
  )
  const list = useGetNotificationsQuery(query)
  const items = list.data?.items ?? []
  const filtered = !!search.trim() || type !== 'all' || readState !== 'all'

  const resetFilters = () => {
    setSearch('')
    setType('all')
    setReadState('all')
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Notification log"
        description="Notifications the platform sent to riders, newest first. This is a record only: Revvie has no way to send or broadcast a notification from the console yet."
      />

      <NotificationTotals />

      <div>
        <Toolbar
          search={
            <SearchInput
              value={search}
              onValueChange={setSearch}
              debounceMs={350}
              placeholder="Search title, message or rider"
              aria-label="Search notifications"
            />
          }
          filters={
            <>
              <Select
                value={type}
                onValueChange={(v) => {
                  setType(v)
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-48 max-sm:flex-1" aria-label="Filter by type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  {FILTERABLE_NOTIFICATION_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {notificationTypeLabel(t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={readState}
                onValueChange={(v) => {
                  setReadState(v as 'all' | 'unread')
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-48 max-sm:flex-1" aria-label="Filter by read state">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Read and unread</SelectItem>
                  <SelectItem value="unread">Unread only</SelectItem>
                </SelectContent>
              </Select>
            </>
          }
        />

        <AdminTableCard
          label="Notification log"
          columns={COLUMNS}
          what="load the notification log"
          loading={list.isLoading}
          fetching={list.isFetching}
          error={list.isError ? list.error : undefined}
          onRetry={() => void list.refetch()}
          isEmpty={items.length === 0}
          emptyTitle={filtered ? 'No notifications match' : 'No notifications sent yet'}
          emptyDescription={
            filtered
              ? 'Try a different search, type or read state.'
              : 'Notifications appear here as soon as the platform sends one.'
          }
          emptyAction={filtered ? <ClearFiltersButton onClick={resetFilters} /> : undefined}
          page={page}
          pageSize={PAGE_SIZE}
          total={list.data?.pagination.total}
          onPageChange={setPage}
          itemLabel="notifications"
          head={
            <TableRow>
              <TableHead>Notification</TableHead>
              <TableHead className="hidden md:table-cell">Rider</TableHead>
              <TableHead className="hidden lg:table-cell">Type</TableHead>
              <TableHead className="hidden xl:table-cell">Delivery</TableHead>
              <TableHead>Read</TableHead>
              <TableHead className="hidden sm:table-cell">Sent</TableHead>
            </TableRow>
          }
        >
          {items.map((n) => (
            <TableRow key={n.id}>
              <TableCell primary>
                <RowTitleButton
                  onClick={() => setSelected(n)}
                  title={n.title}
                  caption={n.message || notificationTypeLabel(n.type)}
                />
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <span className="block max-w-[14rem] truncate type-body-dense text-text-primary">
                  {n.user.name || 'Unnamed rider'}
                </span>
                <span className="block max-w-[14rem] truncate type-caption text-text-muted">
                  {n.user.email || '—'}
                </span>
              </TableCell>
              <TableCell className="hidden lg:table-cell type-body-dense text-text-secondary">
                {notificationTypeLabel(n.type)}
              </TableCell>
              <TableCell className="hidden xl:table-cell type-body-dense text-text-secondary">
                {deliveryLabel(n)}
              </TableCell>
              <TableCell>
                {n.isRead ? (
                  <Badge tone="neutral" size="sm">
                    Read
                  </Badge>
                ) : (
                  <Badge tone="info" size="sm">
                    Unread
                  </Badge>
                )}
              </TableCell>
              <TableCell className="hidden sm:table-cell whitespace-nowrap type-body-dense text-text-secondary">
                {formatDateTime(n.createdAt) ?? '—'}
              </TableCell>
            </TableRow>
          ))}
        </AdminTableCard>
      </div>

      <AdminDetailSheet
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.title ?? 'Notification'}
        description={selected ? notificationTypeLabel(selected.type) : undefined}
        footer={
          selected ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/admin/users?user=${encodeURIComponent(selected.user.id)}`}>
                Open rider
              </Link>
            </Button>
          ) : undefined
        }
      >
        {selected && (
          <>
            {selected.message ? (
              <p className="whitespace-pre-wrap type-body text-text-primary">
                {selected.message}
              </p>
            ) : null}
            <KeyValueList
              items={[
                {
                  label: 'Rider',
                  value: [selected.user.name, selected.user.email].filter(Boolean).join(' · '),
                },
                { label: 'Sent', value: formatDateTime(selected.createdAt) },
                { label: 'Delivery', value: deliveryLabel(selected) },
                {
                  label: 'Read',
                  value: selected.isRead
                    ? (formatDateTime(selected.readAt) ?? 'Yes')
                    : 'Not yet',
                },
                {
                  label: 'About',
                  value: selected.relatedType ? humanize(selected.relatedType) : null,
                },
                {
                  label: 'Related id',
                  value: selected.relatedId,
                  mono: true,
                  copyable: selected.relatedId ?? undefined,
                },
              ]}
            />
          </>
        )}
      </AdminDetailSheet>
    </div>
  )
}
