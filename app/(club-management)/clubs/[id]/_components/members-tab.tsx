'use client'

import { useState } from 'react'
import Link from 'next/link'

import {
  EmptyState,
  ErrorState,
  SectionHeader,
  TableMessageRow,
  TablePagination,
  TableSkeletonRows,
} from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useGetClubMembersPageQuery } from '@/features/club-console/api'
import { formatDate, formatNumber, roleLabel } from '@/features/club-console/lib'

import { PersonCell } from '../../_components/club-ui'

const PAGE_SIZE = 20

/**
 * Read-only member roster (`GET /clubs/:id/members`, 20 per page, oldest first). Emails are
 * in the payload but never shown here; managers edit roles and moderate from Manage.
 */
export function MembersTab({
  clubId,
  memberCount,
  canManage,
}: {
  clubId: string
  memberCount: number | null
  canManage: boolean
}) {
  const [page, setPage] = useState(1)
  const { data, isLoading, isFetching, isError, error, refetch } = useGetClubMembersPageQuery({
    clubId,
    page,
  })
  const members = data?.members ?? []

  return (
    <section aria-labelledby="club-members-heading">
      <SectionHeader
        id="club-members-heading"
        title="Members"
        description={
          memberCount !== null ? `${formatNumber(memberCount)} in this club` : undefined
        }
        action={
          canManage ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/clubs/${clubId}/manage?tab=members`}>Manage members</Link>
            </Button>
          ) : null
        }
      />
      {isError ? (
        <ErrorState what="load members" error={error} onRetry={refetch} retrying={isFetching} />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <Table aria-label="Club members" aria-busy={isFetching}>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead className="hidden sm:table-cell">Role</TableHead>
                <TableHead className="hidden md:table-cell">Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeletonRows rows={6} columns={3} />
              ) : members.length === 0 ? (
                <TableMessageRow colSpan={3}>
                  <EmptyState bare title="No members yet" />
                </TableMessageRow>
              ) : (
                members.map((m) => {
                  const role = roleLabel(m.role, m.roleDetails)
                  return (
                    <TableRow key={m.userId}>
                      <TableCell>
                        <PersonCell
                          id={m.user.id}
                          name={m.user.name}
                          avatar={m.user.avatar}
                          caption={<span className="sm:hidden">{role ?? ''}</span>}
                        />
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{role ?? '—'}</TableCell>
                      <TableCell className="hidden text-text-secondary md:table-cell">
                        {formatDate(m.joinedAt)}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
          {(page > 1 || data?.hasMore) && (
            <TablePagination
              page={page}
              pageSize={PAGE_SIZE}
              total={memberCount ?? undefined}
              hasNext={data?.hasMore}
              onPageChange={setPage}
              itemLabel="members"
              loading={isFetching}
            />
          )}
        </Card>
      )}
    </section>
  )
}
