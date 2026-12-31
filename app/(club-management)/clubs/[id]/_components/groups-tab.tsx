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
import { Badge } from '@/components/ui/badge'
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
import {
  useCancelClubGroupJoinMutation,
  useGetClubGroupsQuery,
  useJoinClubGroupMutation,
  useLeaveClubGroupMutation,
} from '@/features/club-console/api'
import { formatNumber } from '@/features/club-console/lib'
import type { ClubGroup } from '@/features/club-console/schemas'

import { runWithToast } from '../../_components/club-ui'

const PAGE_SIZE = 20

/**
 * Sub-groups for members (`GET /clubs/:id/groups`, members only). Join, ask to join,
 * cancel a request or leave, all through the club group endpoints. Group chat itself is in
 * the mobile app.
 */
export function GroupsTab({
  clubId,
  currentUserId,
  canManage,
}: {
  clubId: string
  currentUserId: string | null
  canManage: boolean
}) {
  const [page, setPage] = useState(1)
  const { data, isLoading, isFetching, isError, error, refetch } = useGetClubGroupsQuery({
    clubId,
    page,
  })
  const groups = data?.items ?? []
  const total = data?.pagination.total

  return (
    <section aria-labelledby="club-groups-heading">
      <SectionHeader
        id="club-groups-heading"
        title="Groups"
        description="Smaller crews inside the club. Group chat happens in the Revvie app."
        action={
          canManage ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/clubs/${clubId}/manage?tab=groups`}>Manage groups</Link>
            </Button>
          ) : null
        }
      />
      {isError ? (
        <ErrorState what="load groups" error={error} onRetry={refetch} retrying={isFetching} />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <Table aria-label="Club groups" aria-busy={isFetching}>
            <TableHeader>
              <TableRow>
                <TableHead>Group</TableHead>
                <TableHead numeric className="hidden sm:table-cell">
                  Members
                </TableHead>
                <TableHead className="hidden md:table-cell">Joining</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Your membership</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeletonRows rows={3} columns={4} />
              ) : groups.length === 0 ? (
                <TableMessageRow colSpan={4}>
                  <EmptyState bare title="No groups yet" />
                </TableMessageRow>
              ) : (
                groups.map((group) => (
                  <TableRow key={group.id}>
                    <TableCell className="whitespace-normal">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-2 type-title-sm text-text-primary">
                          {group.name}
                          {group.isAnnouncement && group.name !== 'Announcements' && (
                            <Badge tone="neutral" size="sm">
                              Announcements
                            </Badge>
                          )}
                        </span>
                        {group.description && (
                          <span className="type-caption line-clamp-2 text-text-secondary">
                            {group.description}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell numeric className="hidden sm:table-cell">
                      {formatNumber(group._count?.members)}
                    </TableCell>
                    <TableCell className="hidden text-text-secondary md:table-cell">
                      {group.isAnnouncement
                        ? 'Everyone'
                        : group.joinApprovalRequired
                          ? 'Approval'
                          : 'Open'}
                    </TableCell>
                    <TableCell className="text-right">
                      <GroupMembershipAction
                        clubId={clubId}
                        group={group}
                        isCreator={group.creatorId === currentUserId}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {(total ?? 0) > PAGE_SIZE && (
            <TablePagination
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              onPageChange={setPage}
              itemLabel="groups"
              loading={isFetching}
            />
          )}
        </Card>
      )}
    </section>
  )
}

function GroupMembershipAction({
  clubId,
  group,
  isCreator,
}: {
  clubId: string
  group: ClubGroup
  isCreator: boolean
}) {
  const [join, joinState] = useJoinClubGroupMutation()
  const [cancel, cancelState] = useCancelClubGroupJoinMutation()
  const [leave, leaveState] = useLeaveClubGroupMutation()
  const args = { clubId, groupId: group.id }

  if (group.isMember) {
    // Announcements can't be left; creators delete instead of leaving (backend rules).
    if (group.isAnnouncement || isCreator) {
      return <span className="type-caption text-text-secondary">{isCreator ? 'You created it' : 'Joined'}</span>
    }
    return (
      <Button
        variant="outline"
        size="xs"
        loading={leaveState.isLoading}
        aria-label={`Leave ${group.name}`}
        onClick={() =>
          runWithToast(() => leave(args).unwrap(), {
            success: `You left ${group.name}`,
            error: "Couldn't leave the group",
          })
        }
      >
        Leave
      </Button>
    )
  }

  if (group.requestStatus === 'PENDING') {
    return (
      <Button
        variant="secondary"
        size="xs"
        loading={cancelState.isLoading}
        aria-label={`Cancel your request to join ${group.name}`}
        onClick={() =>
          runWithToast(() => cancel(args).unwrap(), {
            success: 'Request cancelled',
            error: "Couldn't cancel the request",
          })
        }
      >
        Cancel request
      </Button>
    )
  }

  return (
    <Button
      variant="secondary"
      size="xs"
      loading={joinState.isLoading}
      aria-label={`${group.joinApprovalRequired ? 'Ask to join' : 'Join'} ${group.name}`}
      onClick={() =>
        runWithToast(() => join(args).unwrap(), {
          success: group.joinApprovalRequired
            ? 'Request sent to the group admins'
            : `You joined ${group.name}`,
          error: "Couldn't join the group",
        })
      }
    >
      {group.joinApprovalRequired ? 'Ask to join' : 'Join'}
    </Button>
  )
}
