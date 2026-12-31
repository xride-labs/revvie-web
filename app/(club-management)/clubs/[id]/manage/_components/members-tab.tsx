'use client'

import { useState } from 'react'

import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  RowActions,
  TableMessageRow,
  TablePagination,
  TableSkeletonRows,
  type RowAction,
} from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormField } from '@/components/ui/form-field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  useGetClubMembersPageQuery,
  useGetClubRoleListQuery,
} from '@/features/club-console/api'
import {
  MEMBER_STATUS_COPY,
  MODERATION_ACTION_COPY,
  MODERATION_DURATIONS,
  assignableRoles,
  formatDate,
  formatNumber,
  isFounderMembership,
  moderationActionsFor,
  roleLabel,
  type ClubViewerAccess,
  type ModerationActionCode,
} from '@/features/club-console/lib'
import type { ClubMemberRow } from '@/features/club-console/schemas'
import {
  useAssignClubMemberRoleMutation,
  useModerateClubMemberMutation,
  useRemoveMemberMutation,
} from '@/features/clubs/api'
import { formatRelativeTime, useNow } from '@/shared/lib/relative-time'

import { PersonCell, runWithToast } from '../../../_components/club-ui'

const PAGE_SIZE = 20

/**
 * Member roster for managers (`GET /clubs/:id/members`, 20 per page). Role changes use
 * `POST /clubs/:id/members/:userId/role` with the club's real role list (system + custom),
 * moderation `POST .../moderation`, removal `DELETE .../members/:userId`. The founder row
 * is read-only, as is your own.
 */
export function MembersTab({
  clubId,
  ownerId,
  memberTotal,
  currentUserId,
  access,
}: {
  clubId: string
  ownerId: string
  memberTotal: number | null
  currentUserId: string | null
  access: ClubViewerAccess
}) {
  const now = useNow()
  const [page, setPage] = useState(1)
  const { data, isLoading, isFetching, isError, error, refetch } = useGetClubMembersPageQuery({
    clubId,
    page,
  })
  const { data: roles } = useGetClubRoleListQuery(clubId, { skip: !access.canManageRoles })
  const options = assignableRoles(roles ?? [])

  const [assignRole] = useAssignClubMemberRoleMutation()
  const [removeMember, removeState] = useRemoveMemberMutation()
  const [roleBusy, setRoleBusy] = useState<string | null>(null)
  const [moderating, setModerating] = useState<ClubMemberRow | null>(null)
  const [removing, setRemoving] = useState<ClubMemberRow | null>(null)

  const members = data?.members ?? []

  const changeRole = async (member: ClubMemberRow, roleId: string) => {
    const role = options.find((r) => r.id === roleId)
    setRoleBusy(member.userId)
    await runWithToast(() => assignRole({ clubId, userId: member.userId, roleId }).unwrap(), {
      success: `${member.user.name || 'Member'} is now ${role?.name ?? 'updated'}`,
      error: "Couldn't change the role",
    })
    setRoleBusy(null)
  }

  return (
    <section aria-label="Members">
      {isError ? (
        <ErrorState what="load members" error={error} onRetry={refetch} retrying={isFetching} />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <Table aria-label="Club members" aria-busy={isFetching}>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead className="hidden sm:table-cell">Role</TableHead>
                <TableHead className="hidden sm:table-cell">Status</TableHead>
                <TableHead className="hidden lg:table-cell">Joined</TableHead>
                <TableHead numeric className="hidden lg:table-cell">
                  Messages
                </TableHead>
                <TableHead className="w-0">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeletonRows rows={6} columns={6} />
              ) : members.length === 0 ? (
                <TableMessageRow colSpan={6}>
                  <EmptyState bare title="No members yet" />
                </TableMessageRow>
              ) : (
                members.map((member) => {
                  const founder = isFounderMembership(member, ownerId)
                  const self = member.userId === currentUserId
                  const label = founder ? 'Founder' : roleLabel(member.role, member.roleDetails)
                  const status = MEMBER_STATUS_COPY[member.status]
                  const canEditRole =
                    access.canManageRoles && !founder && !self && options.length > 0
                  const actions: RowAction[] = []
                  if (!founder && !self && access.canModerate) {
                    actions.push({ label: 'Moderate…', onSelect: () => setModerating(member) })
                  }
                  if (!founder && !self && access.canManageMembers) {
                    actions.push({
                      label: 'Remove from club',
                      destructive: true,
                      separated: actions.length > 0,
                      onSelect: () => setRemoving(member),
                    })
                  }
                  const lastActive = formatRelativeTime(member.lastInteractionAt, now, '')
                  const roleControl = canEditRole ? (
                    <Select
                      value={member.roleDetails?.id ?? member.roleId ?? undefined}
                      onValueChange={(v) => changeRole(member, v)}
                      disabled={roleBusy === member.userId}
                    >
                      <SelectTrigger
                        size="sm"
                        className="min-w-36"
                        aria-label={`Role for ${member.user.name || 'member'}`}
                      >
                        <SelectValue placeholder={label ?? 'Choose a role'} />
                      </SelectTrigger>
                      <SelectContent>
                        {options.map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    (label ?? '—')
                  )
                  const statusBadge = (
                    <Badge tone={status.tone} size="sm">
                      {status.label}
                    </Badge>
                  )
                  return (
                    <TableRow key={member.userId}>
                      <TableCell className="whitespace-normal">
                        <PersonCell
                          id={member.user.id}
                          name={member.user.name}
                          avatar={member.user.avatar}
                          caption={
                            self ? 'You' : lastActive ? `Active ${lastActive}` : 'No activity yet'
                          }
                        />
                        {/* Phones have no room for the Role and Status columns. */}
                        <div className="mt-2 flex flex-wrap items-center gap-2 pl-12 sm:hidden">
                          {roleControl}
                          {member.status !== 'ACTIVE' && statusBadge}
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{roleControl}</TableCell>
                      <TableCell className="hidden sm:table-cell">{statusBadge}</TableCell>
                      <TableCell className="hidden text-text-secondary lg:table-cell">
                        {formatDate(member.joinedAt)}
                      </TableCell>
                      <TableCell numeric className="hidden lg:table-cell">
                        {formatNumber(member.messageCount)}
                      </TableCell>
                      <TableCell className="text-right">
                        {actions.length > 0 && (
                          <RowActions
                            actions={actions}
                            label={`Actions for ${member.user.name || 'member'}`}
                          />
                        )}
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
              total={memberTotal ?? undefined}
              hasNext={data?.hasMore}
              onPageChange={setPage}
              itemLabel="members"
              loading={isFetching}
            />
          )}
        </Card>
      )}

      <ModerationDialog
        clubId={clubId}
        member={moderating}
        onClose={() => setModerating(null)}
      />

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remove ${removing?.user.name || 'this member'}?`}
        description="They leave every club group and chat. They can ask to join again unless you ban them instead."
        confirmLabel="Remove"
        destructive
        loading={removeState.isLoading}
        onConfirm={async () => {
          if (!removing) return
          const ok = await runWithToast(
            () => removeMember({ clubId, userId: removing.userId }).unwrap(),
            { success: 'Member removed', error: "Couldn't remove the member" },
          )
          if (ok) setRemoving(null)
        }}
      />
    </section>
  )
}

function ModerationDialog({
  clubId,
  member,
  onClose,
}: {
  clubId: string
  member: ClubMemberRow | null
  onClose: () => void
}) {
  return (
    <Dialog open={!!member} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="form">
        {member && <ModerationForm key={member.userId} clubId={clubId} member={member} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function ModerationForm({
  clubId,
  member,
  onDone,
}: {
  clubId: string
  member: ClubMemberRow
  onDone: () => void
}) {
  const available = moderationActionsFor(member.status)
  const [action, setAction] = useState<ModerationActionCode>(available[0])
  const [duration, setDuration] = useState<string>(String(MODERATION_DURATIONS[1].ms))
  const [reason, setReason] = useState('')
  const [moderate, { isLoading }] = useModerateClubMemberMutation()
  const copy = MODERATION_ACTION_COPY[action]
  const name = member.user.name || 'this member'

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const ms = copy.timed && duration !== 'null' ? Number(duration) : undefined
    const ok = await runWithToast(
      () =>
        moderate({
          clubId,
          userId: member.userId,
          data: { action, expiresInMs: ms, reason: reason.trim() || undefined },
        }).unwrap(),
      { success: `${copy.label} applied to ${name}`, error: "Couldn't apply the action" },
    )
    if (ok) onDone()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>Moderate {name}</DialogTitle>
        <DialogDescription>
          Currently {MEMBER_STATUS_COPY[member.status].label.toLowerCase()}. Every action is
          recorded in the moderation log.
        </DialogDescription>
      </DialogHeader>

      <FormField label="Action" hint={copy.description}>
        <Select value={action} onValueChange={(v) => setAction(v as ModerationActionCode)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {available.map((code) => (
              <SelectItem key={code} value={code}>
                {MODERATION_ACTION_COPY[code].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>

      {copy.timed && (
        <FormField label="For how long">
          <Select value={duration} onValueChange={setDuration}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODERATION_DURATIONS.map((d) => (
                <SelectItem key={d.label} value={String(d.ms)}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      )}

      <FormField label="Reason" optional hint="Kept in the club's moderation log.">
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={3} />
      </FormField>

      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant={copy.lifts ? 'default' : 'destructive'}
          loading={isLoading}
        >
          {copy.label}
        </Button>
      </DialogFooter>
    </form>
  )
}
