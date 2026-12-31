'use client'

import { useState } from 'react'


import {
  EmptyState,
  ErrorState,
  TableMessageRow,
  TableSkeletonRows,
  Toolbar,
} from '@/components/patterns'
import { BulkActionBar } from '@/components/bulk-action-bar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/components/ui/sonner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { clubsApi } from '@/core/store/api/services'
import { useAppDispatch } from '@/core/store/hooks'
import { usePerformClubManagerBulkActionMutation } from '@/features/admin/api'
import { useGetClubJoinRequestsQuery } from '@/features/club-console/api'
import { formatAnswer, formatDate, formatNumber } from '@/features/club-console/lib'
import type { ClubJoinRequestRow, JoinRequestStatusFilter } from '@/features/club-console/schemas'
import { useApproveRequestMutation, useRejectRequestMutation } from '@/features/clubs/api'
import { useBulkSelection } from '@/hooks/use-bulk-selection'

import { PersonCell, errorText, runWithToast } from '../../../_components/club-ui'

const STATUS_FILTERS: { value: JoinRequestStatusFilter; label: string }[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'ALL', label: 'All requests' },
]

const STATUS_BADGE: Record<string, { label: string; tone: 'info' | 'neutral' | 'danger' }> = {
  PENDING: { label: 'Pending', tone: 'info' },
  APPROVED: { label: 'Approved', tone: 'neutral' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
}

function Application({ request }: { request: ClubJoinRequestRow }) {
  if (!request.message && request.answers.length === 0) {
    return <span className="text-text-muted">No message</span>
  }
  return (
    <div className="flex max-w-[48ch] flex-col gap-1">
      {request.message && (
        <p className="type-body-dense whitespace-pre-line text-text-primary">{request.message}</p>
      )}
      {request.answers.length > 0 && (
        <details className="group">
          <summary className="w-fit cursor-pointer rounded-xs py-1 font-display text-[13px] font-semibold text-brand-primary-text">
            {request.answers.length} {request.answers.length === 1 ? 'answer' : 'answers'}
          </summary>
          <dl className="mt-1 flex flex-col gap-2 border-l-2 border-hairline pl-3">
            {request.answers.map((a, i) => (
              <div key={a.questionId ?? i}>
                <dt className="type-caption text-text-secondary">{a.question ?? 'Question'}</dt>
                <dd className="type-body-dense text-text-primary">{formatAnswer(a.answer)}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  )
}

/**
 * Join requests (`GET /clubs/:id/requests?status=`). Approve/reject one at a time through
 * the club endpoints, or several pending ones through the club-manager bulk endpoint.
 */
export function RequestsTab({ clubId }: { clubId: string }) {
  const dispatch = useAppDispatch()
  const [status, setStatus] = useState<JoinRequestStatusFilter>('PENDING')
  const { data, isLoading, isFetching, isError, error, refetch } = useGetClubJoinRequestsQuery({
    clubId,
    status,
  })
  const requests = data ?? []
  const pendingIds = requests.filter((r) => r.status === 'PENDING').map((r) => r.id)

  const selection = useBulkSelection()
  const [bulkBusy, setBulkBusy] = useState<'approve' | 'reject' | null>(null)
  const [busyRow, setBusyRow] = useState<string | null>(null)
  const [approve] = useApproveRequestMutation()
  const [reject] = useRejectRequestMutation()
  const [bulkAction] = usePerformClubManagerBulkActionMutation()

  const decide = async (request: ClubJoinRequestRow, action: 'approve' | 'reject') => {
    setBusyRow(request.id)
    const name = request.user.name || 'the rider'
    await runWithToast(
      () =>
        (action === 'approve' ? approve : reject)({ clubId, userId: request.userId }).unwrap(),
      action === 'approve'
        ? { success: `${name} is now a member`, error: "Couldn't approve the request" }
        : { success: 'Request rejected', error: "Couldn't reject the request" },
    )
    selection.set(request.id, false)
    setBusyRow(null)
  }

  const runBulk = async (action: 'approve' | 'reject') => {
    const ids = selection.selectedIds.filter((id) => pendingIds.includes(id))
    if (!ids.length) return
    setBulkBusy(action)
    try {
      const result = await bulkAction({ module: 'club-member-requests', action, ids }).unwrap()
      selection.clear()
      const verb = action === 'approve' ? 'approved' : 'rejected'
      if (result.failed > 0) {
        toast.warning(`${result.processed} ${verb}, ${result.failed} failed`)
      } else {
        toast.success(`${result.processed} ${result.processed === 1 ? 'request' : 'requests'} ${verb}`)
      }
    } catch (err) {
      toast.error(`Couldn't ${action} the requests`, { description: errorText(err, 'Try again.') })
    } finally {
      // The bulk endpoint lives on the admin API slice, so refresh club data by hand.
      dispatch(
        clubsApi.util.invalidateTags([
          { type: 'ClubMember', id: clubId },
          { type: 'Club', id: clubId },
        ]),
      )
      setBulkBusy(null)
    }
  }

  const allSelected = pendingIds.length > 0 && pendingIds.every((id) => selection.isSelected(id))
  const someSelected = pendingIds.some((id) => selection.isSelected(id))
  const showStatus = status !== 'PENDING'
  const columns = showStatus ? 6 : 5

  return (
    <section aria-label="Join requests">
      <Toolbar
        filters={
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v as JoinRequestStatusFilter)
              selection.clear()
            }}
          >
            <SelectTrigger size="sm" aria-label="Show requests" className="min-w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTERS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {isError ? (
        <ErrorState what="load join requests" error={error} onRetry={refetch} retrying={isFetching} />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <Table aria-label="Join requests" aria-busy={isFetching}>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  {pendingIds.length > 0 && (
                    <Checkbox
                      checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                      onCheckedChange={() => selection.toggleAll(pendingIds)}
                      aria-label="Select all pending requests"
                    />
                  )}
                </TableHead>
                <TableHead>Rider</TableHead>
                <TableHead className="hidden md:table-cell">Application</TableHead>
                <TableHead className="hidden sm:table-cell">Requested</TableHead>
                {showStatus && <TableHead>Status</TableHead>}
                <TableHead className="text-right">
                  <span className="sr-only">Decision</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeletonRows rows={4} columns={columns} />
              ) : requests.length === 0 ? (
                <TableMessageRow colSpan={columns}>
                  <EmptyState
                    bare
                    title={status === 'PENDING' ? 'No pending requests' : 'No requests here'}
                    description={
                      status === 'PENDING'
                        ? 'New requests to join appear here for review.'
                        : undefined
                    }
                  />
                </TableMessageRow>
              ) : (
                requests.map((request) => {
                  const pending = request.status === 'PENDING'
                  const mutual = request.mutualFriendsCount
                  const badge = STATUS_BADGE[request.status]
                  return (
                    <TableRow
                      key={request.id}
                      data-state={selection.isSelected(request.id) ? 'selected' : undefined}
                    >
                      <TableCell>
                        {pending && (
                          <Checkbox
                            checked={selection.isSelected(request.id)}
                            onCheckedChange={() => selection.toggle(request.id)}
                            aria-label={`Select ${request.user.name || 'request'}`}
                          />
                        )}
                      </TableCell>
                      <TableCell className="align-top whitespace-normal">
                        <PersonCell
                          id={request.user.id}
                          name={request.user.name}
                          avatar={request.user.avatar}
                          caption={
                            mutual ? `${formatNumber(mutual)} mutual ${mutual === 1 ? 'friend' : 'friends'}` : undefined
                          }
                        />
                        <div className="mt-2 md:hidden">
                          <Application request={request} />
                        </div>
                      </TableCell>
                      <TableCell className="hidden align-top md:table-cell">
                        <Application request={request} />
                      </TableCell>
                      <TableCell className="hidden align-top text-text-secondary sm:table-cell">
                        {formatDate(request.createdAt)}
                      </TableCell>
                      {showStatus && (
                        <TableCell className="align-top">
                          {badge ? (
                            <Badge tone={badge.tone} size="sm">
                              {badge.label}
                            </Badge>
                          ) : (
                            request.status
                          )}
                        </TableCell>
                      )}
                      <TableCell className="align-top">
                        {pending && (
                          // Stacked on phones: side by side they push Approve off the screen.
                          <div className="flex flex-col items-end gap-2 sm:flex-row sm:justify-end">
                            <Button
                              size="xs"
                              variant="outline"
                              disabled={busyRow === request.id}
                              onClick={() => decide(request, 'reject')}
                              aria-label={`Reject ${request.user.name || 'request'}`}
                            >
                              Reject
                            </Button>
                            <Button
                              size="xs"
                              variant="secondary"
                              loading={busyRow === request.id}
                              onClick={() => decide(request, 'approve')}
                              aria-label={`Approve ${request.user.name || 'request'}`}
                            >
                              Approve
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      <BulkActionBar
        count={selection.count}
        busyKey={bulkBusy}
        onClear={selection.clear}
        actions={[
          { key: 'reject', label: 'Reject', variant: 'secondary', onClick: () => runBulk('reject') },
          { key: 'approve', label: 'Approve', onClick: () => runBulk('approve') },
        ]}
      />
    </section>
  )
}
