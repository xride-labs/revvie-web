'use client'

import Link from 'next/link'

import {
  EmptyState,
  ErrorState,
  TableMessageRow,
  TableSkeletonRows,
} from '@/components/patterns'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useGetClubModerationLogQuery } from '@/features/club-console/api'
import { formatDateTime, moderationLogLabel } from '@/features/club-console/lib'

function UserLink({ id, name }: { id: string; name: string | null | undefined }) {
  return (
    <Link href={`/profile/${id}`} className="hover:underline hover:underline-offset-4">
      {name || 'Unnamed rider'}
    </Link>
  )
}

/** The club's moderation audit log (`GET /clubs/:id/moderation`, latest 100 actions). */
export function ModerationLogTab({ clubId }: { clubId: string }) {
  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetClubModerationLogQuery(clubId)
  const entries = data ?? []

  if (isError) {
    return <ErrorState what="load the moderation log" error={error} onRetry={refetch} retrying={isFetching} />
  }

  return (
    <section aria-label="Moderation log">
      <p className="pb-4 type-body-dense text-text-secondary">
        Every mute, suspension, ban and removal, newest first (latest 100).
      </p>
      <Card padding="none" className="overflow-hidden">
        <Table aria-label="Moderation log" aria-busy={isFetching}>
          <TableHeader>
            <TableRow>
              <TableHead className="hidden sm:table-cell">When</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Member</TableHead>
              <TableHead className="hidden md:table-cell">By</TableHead>
              <TableHead className="hidden lg:table-cell">Reason</TableHead>
              <TableHead className="hidden lg:table-cell">Until</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableSkeletonRows rows={4} columns={6} />
            ) : entries.length === 0 ? (
              <TableMessageRow colSpan={6}>
                <EmptyState bare title="No moderation actions yet" />
              </TableMessageRow>
            ) : (
              entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="hidden whitespace-nowrap text-text-secondary sm:table-cell">
                    {formatDateTime(entry.createdAt)}
                  </TableCell>
                  <TableCell>
                    {moderationLogLabel(entry.action)}
                    {/* The When column does not fit beside the member on a phone. */}
                    <span className="block type-caption text-text-secondary sm:hidden">
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <UserLink id={entry.targetUserId} name={entry.target?.name} />
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <UserLink id={entry.actorId} name={entry.actor?.name} />
                  </TableCell>
                  <TableCell className="hidden max-w-[32ch] text-text-secondary lg:table-cell">
                    {entry.reason || '—'}
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-text-secondary lg:table-cell">
                    {entry.expiresAt ? formatDateTime(entry.expiresAt) : '—'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </section>
  )
}
