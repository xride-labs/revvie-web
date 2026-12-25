'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CheckIcon, ChecksIcon, TrashIcon } from '@phosphor-icons/react'

import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  RowActions,
  TablePagination,
} from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  NOTIFICATION_PAGE_SIZE,
  useClearNotificationsMutation,
  useDeleteNotificationMutation,
  useGetNotificationListQuery,
  useGetNotificationUnreadCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from '@/features/notifications/api'
import {
  formatRelativeTime,
  notificationCategory,
  notificationHref,
} from '@/features/notifications/present'
import type { AppNotification } from '@/features/notifications/schemas'
import { cn } from '@/lib/utils'

type Filter = 'all' | 'unread'

export function NotificationCenter() {
  const [filter, setFilter] = useState<Filter>('all')
  const [page, setPage] = useState(1)
  const [clearOpen, setClearOpen] = useState(false)

  const { data, error, isLoading, isFetching, refetch } = useGetNotificationListQuery({
    page,
    limit: NOTIFICATION_PAGE_SIZE,
    unreadOnly: filter === 'unread',
  })
  const { data: count } = useGetNotificationUnreadCountQuery()
  const [markAll, { isLoading: markingAll }] = useMarkAllNotificationsReadMutation()
  const [clearAll, { isLoading: clearing }] = useClearNotificationsMutation()

  const unread = count?.unread ?? 0
  const total = data?.pagination.total ?? 0
  const items = data?.items ?? []

  // Deleting the last row of a later page leaves an empty page behind: step back (adjusting
  // state during render, React's documented alternative to an effect for derived resets).
  if (!isFetching && data && data.items.length === 0 && page > 1) {
    setPage(Math.max(1, Math.min(page - 1, data.pagination.totalPages || 1)))
  }

  const handleMarkAll = async () => {
    try {
      const res = await markAll().unwrap()
      toast.success(
        res.updated === 1 ? 'Marked 1 notification as read' : 'Marked all as read',
      )
    } catch {
      toast.error("Couldn't mark notifications as read. Try again.")
    }
  }

  const handleClear = async () => {
    try {
      await clearAll().unwrap()
      setClearOpen(false)
      setPage(1)
      toast.success('Notifications cleared')
    } catch {
      toast.error("Couldn't clear notifications. Try again.")
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6 lg:px-8">
      <PageHeader
        title="Notifications"
        description="Join requests, ride updates and other activity on your account. Push alerts for the same events go to the Revvie app on your phone."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleMarkAll}
              loading={markingAll}
              disabled={unread === 0}
            >
              <ChecksIcon size={18} aria-hidden />
              Mark all as read
            </Button>
            <RowActions
              label="More notification actions"
              actions={[
                {
                  label: 'Clear all notifications',
                  icon: TrashIcon,
                  destructive: true,
                  disabled: total === 0 && filter === 'all',
                  onSelect: () => setClearOpen(true),
                },
              ]}
            />
          </>
        }
      />

      <Tabs
        value={filter}
        onValueChange={(v) => {
          setFilter(v as Filter)
          setPage(1)
        }}
        className="mb-4"
      >
        <TabsList variant="segmented" aria-label="Filter notifications">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="unread">
            Unread
            {unread > 0 && <span className="tabular-nums">({unread > 99 ? '99+' : unread})</span>}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorState
          what="load your notifications"
          error={error}
          onRetry={refetch}
          retrying={isFetching}
        />
      ) : items.length === 0 ? (
        filter === 'unread' ? (
          <EmptyState
            title="No unread notifications"
            description="You've seen everything. Older notifications are under All."
            action={
              <Button size="sm" variant="secondary" onClick={() => setFilter('all')}>
                Show all
              </Button>
            }
          />
        ) : (
          <EmptyState
            art="bell"
            title="Nothing here yet"
            description="When riders ask to join your club, rides change or someone follows you, it shows up here."
          />
        )
      ) : (
        <Card padding="none" className="overflow-hidden">
          <ul aria-label="Notifications" className="divide-y divide-hairline">
            {items.map((n) => (
              <NotificationRow key={n.id} notification={n} />
            ))}
          </ul>
          <TablePagination
            page={page}
            pageSize={NOTIFICATION_PAGE_SIZE}
            total={total}
            onPageChange={setPage}
            itemLabel={filter === 'unread' ? 'unread' : 'notifications'}
            loading={isFetching}
          />
        </Card>
      )}

      <ConfirmDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        destructive
        title="Clear all notifications?"
        description="This removes every notification from your account, in the app too. It can't be undone."
        confirmLabel="Clear all"
        loading={clearing}
        onConfirm={handleClear}
      />
    </div>
  )
}

function NotificationRow({ notification: n }: { notification: AppNotification }) {
  const [markRead] = useMarkNotificationReadMutation()
  const [remove] = useDeleteNotificationMutation()
  const href = notificationHref(n)
  const unread = !n.isRead

  const handleMarkRead = () => {
    markRead(n.id)
      .unwrap()
      .catch(() => toast.error("Couldn't mark it as read. Try again."))
  }

  const handleDelete = () => {
    remove(n.id)
      .unwrap()
      .then(() => toast.success('Notification deleted'))
      .catch(() => toast.error("Couldn't delete the notification. Try again."))
  }

  const title = (
    <span className={cn('type-title-sm', unread ? 'text-text-primary' : 'text-text-secondary')}>
      {n.title}
    </span>
  )

  return (
    <li className="flex items-start gap-3 px-4 py-3.5">
      <span
        aria-hidden
        className={cn(
          'mt-[7px] size-2 shrink-0 rounded-full',
          unread ? 'bg-brand-primary' : 'bg-transparent',
        )}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="type-caption text-text-muted">
          {unread && <span className="sr-only">Unread. </span>}
          {notificationCategory(n.type)}
          <span aria-hidden> · </span>
          <time dateTime={n.createdAt} title={new Date(n.createdAt).toLocaleString('en-IN')}>
            {formatRelativeTime(n.createdAt)}
          </time>
        </p>
        {href ? (
          <Link
            href={href}
            onClick={() => unread && handleMarkRead()}
            className="w-fit rounded-xs hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            {title}
          </Link>
        ) : (
          <p>{title}</p>
        )}
        {n.message && (
          <p className="type-body-dense break-words text-text-secondary">{n.message}</p>
        )}
      </div>
      <RowActions
        label={`Actions for "${n.title}"`}
        actions={[
          ...(unread
            ? [{ label: 'Mark as read', icon: CheckIcon, onSelect: handleMarkRead }]
            : []),
          {
            label: 'Delete',
            icon: TrashIcon,
            separated: unread,
            onSelect: handleDelete,
          },
        ]}
      />
    </li>
  )
}

function ListSkeleton() {
  return (
    <Card padding="none" aria-busy="true" aria-label="Loading notifications">
      <ul className="divide-y divide-hairline">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex gap-3 px-4 py-3.5">
            <Skeleton className="mt-[7px] size-2 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-28 rounded-xs" />
              <Skeleton className="h-4 w-3/5 rounded-[8px]" />
              <Skeleton className="h-3.5 w-4/5 rounded-xs" />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
