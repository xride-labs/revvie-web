'use client'

import * as React from 'react'
import Link from 'next/link'
import { UserPlusIcon } from '@phosphor-icons/react'

import { ConfirmDialog, RowActions, SectionHeader, type RowAction } from '@/components/patterns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { toast } from '@/components/ui/sonner'
import {
  useSetRideLeadMutation,
  useSetRideParticipantRoleMutation,
  useUpdateRideParticipantStatusMutation,
} from '@/features/rides/api'
import { mutationErrorMessage } from '@/features/rides/errors'
import type {
  RideCrewMember,
  RideDetailWithCrew,
  RideParticipantRole,
} from '@/features/rides/schemas'
import { initials } from '@/shared/lib/initials'

import { InviteRidersDialog } from './invite-riders-dialog'

const ROLE_LABEL: Record<RideParticipantRole, string> = {
  MARSHAL: 'Marshal',
  SWEEP: 'Sweep',
}

/**
 * Who is riding. The organiser approves / declines join requests, invites riders, picks the
 * lead and gives marshal / sweep roles; the lead can also give roles (backend rule). Everyone
 * else sees the confirmed rider list.
 */
export function RideCrew({
  ride,
  viewerId,
  isOrganiser,
  pendingRequestCount,
}: {
  ride: RideDetailWithCrew
  viewerId: string | null
  isOrganiser: boolean
  pendingRequestCount: number
}) {
  const [inviteOpen, setInviteOpen] = React.useState(false)
  const [removing, setRemoving] = React.useState<RideCrewMember | null>(null)
  const [busyUserId, setBusyUserId] = React.useState<string | null>(null)

  const [updateStatus, { isLoading: updating }] = useUpdateRideParticipantStatusMutation()
  const [setRole] = useSetRideParticipantRoleMutation()
  const [setLead] = useSetRideLeadMutation()

  const leadUserId = ride.leadUserId ?? null
  const isLead = !!viewerId && leadUserId === viewerId
  // A ride that is over is a record: no requests to answer and no crew to change. Removing a
  // rider then would also wipe it from their history, with no way to invite them back.
  const ended = ride.status === 'COMPLETED' || ride.status === 'CANCELLED'
  const canAssignRoles = !ended && (isOrganiser || isLead)
  const planned = ride.status === 'PLANNED'

  const requests = ride.participants.filter((p) => p.status === 'REQUESTED')
  const confirmed = ride.participants.filter(
    (p) => p.status === 'ACCEPTED' || p.status === 'COMPLETED',
  )
  // The organiser is a participant row too; show them first.
  confirmed.sort((a, b) =>
    a.userId === ride.creatorId ? -1 : b.userId === ride.creatorId ? 1 : 0,
  )
  const totalParticipants = ride._count?.participants
  const truncated =
    typeof totalParticipants === 'number' && totalParticipants > ride.participants.length

  const run = async (userId: string, action: () => Promise<unknown>, done: string, fail: string) => {
    setBusyUserId(userId)
    try {
      await action()
      toast.success(done)
    } catch (err) {
      toast.error(mutationErrorMessage(err, fail))
    } finally {
      setBusyUserId(null)
    }
  }

  const decide = (p: RideCrewMember, status: 'ACCEPTED' | 'DECLINED') =>
    run(
      p.userId,
      () => updateStatus({ rideId: ride.id, userId: p.userId, status }).unwrap(),
      status === 'ACCEPTED' ? `${p.user.name} is riding` : `Declined ${p.user.name}`,
      status === 'ACCEPTED' ? "Couldn't approve the request." : "Couldn't decline the request.",
    )

  const memberActions = (p: RideCrewMember): RowAction[] => {
    if (ended) return []
    if (p.userId === ride.creatorId) {
      return isOrganiser && leadUserId
        ? [
            {
              label: 'Lead the ride yourself',
              onSelect: () =>
                run(
                  p.userId,
                  () => setLead({ rideId: ride.id, userId: null }).unwrap(),
                  'You lead the ride again',
                  "Couldn't change the lead.",
                ),
            },
          ]
        : []
    }
    const actions: RowAction[] = []
    if (isOrganiser) {
      actions.push(
        leadUserId === p.userId
          ? {
              label: 'Remove as lead',
              onSelect: () =>
                run(
                  p.userId,
                  () => setLead({ rideId: ride.id, userId: null }).unwrap(),
                  `${p.user.name} no longer leads`,
                  "Couldn't change the lead.",
                ),
            }
          : {
              label: 'Make lead',
              onSelect: () =>
                run(
                  p.userId,
                  () => setLead({ rideId: ride.id, userId: p.userId }).unwrap(),
                  `${p.user.name} now leads the ride`,
                  "Couldn't change the lead.",
                ),
            },
      )
    }
    if (canAssignRoles && p.status === 'ACCEPTED') {
      const current = p.role ?? null
      const roleAction = (role: RideParticipantRole | null, label: string): RowAction => ({
        label,
        disabled: current === role,
        separated: role === 'MARSHAL',
        onSelect: () =>
          run(
            p.userId,
            () => setRole({ rideId: ride.id, userId: p.userId, role }).unwrap(),
            role ? `${p.user.name} is now ${ROLE_LABEL[role].toLowerCase()}` : `Cleared ${p.user.name}'s role`,
            "Couldn't change the role.",
          ),
      })
      actions.push(roleAction('MARSHAL', 'Set as marshal'), roleAction('SWEEP', 'Set as sweep'))
      if (current) actions.push(roleAction(null, 'Clear role'))
    }
    if (isOrganiser) {
      actions.push({
        label: 'Remove from ride',
        destructive: true,
        separated: true,
        onSelect: () => setRemoving(p),
      })
    }
    return actions
  }

  const removeRider = async () => {
    if (!removing) return
    try {
      await updateStatus({ rideId: ride.id, userId: removing.userId, status: 'CANCELLED' }).unwrap()
      toast.success(`Removed ${removing.user.name}`)
      setRemoving(null)
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't remove the rider."))
    }
  }

  return (
    <aside aria-label="Riders and join requests" className="flex min-w-0 flex-col gap-6">
      {isOrganiser && !ended && (
        <section aria-labelledby="ride-requests">
          <SectionHeader
            id="ride-requests"
            as="h2"
            title="Join requests"
            description={
              requests.length
                ? 'Riders waiting for you to confirm their place.'
                : 'New requests show up here.'
            }
          />
          <Card padding="none" className="overflow-hidden">
            {requests.length === 0 ? (
              <p className="px-4 py-5 type-body-dense text-text-muted">
                {pendingRequestCount > 0
                  ? `${pendingRequestCount} waiting, but not in the first ${ride.participants.length} riders loaded.`
                  : 'No requests waiting.'}
              </p>
            ) : (
              <ul className="divide-y divide-hairline">
                {requests.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <PersonLink member={p} />
                    <div className="flex gap-2">
                      <Button
                        size="xs"
                        variant="secondary"
                        disabled={updating && busyUserId === p.userId}
                        onClick={() => decide(p, 'DECLINED')}
                      >
                        Decline<span className="sr-only"> {p.user.name}</span>
                      </Button>
                      <Button
                        size="xs"
                        loading={updating && busyUserId === p.userId}
                        onClick={() => decide(p, 'ACCEPTED')}
                      >
                        Approve<span className="sr-only"> {p.user.name}</span>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      )}

      <section aria-labelledby="ride-crew">
        <SectionHeader
          id="ride-crew"
          title={`Riders (${confirmed.length})`}
          description={
            canAssignRoles
              ? 'Marshals hear SOS alerts first. The sweep rides at the back.'
              : undefined
          }
          action={
            isOrganiser && planned ? (
              <Button size="sm" variant="secondary" onClick={() => setInviteOpen(true)}>
                <UserPlusIcon aria-hidden />
                Invite
              </Button>
            ) : undefined
          }
        />
        <Card padding="none" className="overflow-hidden">
          {confirmed.length === 0 ? (
            <p className="px-4 py-5 type-body-dense text-text-muted">No confirmed riders yet.</p>
          ) : (
            <ul className="divide-y divide-hairline">
              {confirmed.map((p) => {
                const tags = [
                  p.userId === ride.creatorId ? 'Organiser' : null,
                  leadUserId === p.userId || (!leadUserId && p.userId === ride.creatorId)
                    ? 'Lead'
                    : null,
                  p.role ? ROLE_LABEL[p.role] : null,
                  p.userId === viewerId ? 'You' : null,
                ].filter(Boolean)
                const actions = memberActions(p)
                return (
                  <li
                    key={p.id}
                    className="flex min-h-14 items-center gap-3 px-4 py-2"
                    aria-busy={busyUserId === p.userId}
                  >
                    <PersonLink member={p} detail={tags.join(' · ')} />
                    {actions.length > 0 && (
                      <RowActions actions={actions} label={`Actions for ${p.user.name}`} />
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          {truncated && (
            <p className="border-t border-hairline px-4 py-3 type-caption text-text-muted">
              Showing the first {ride.participants.length} of {totalParticipants} riders.
            </p>
          )}
        </Card>
      </section>

      {isOrganiser && (
        <InviteRidersDialog
          rideId={ride.id}
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          excludeIds={ride.participants
            .filter((p) => p.status !== 'DECLINED' && p.status !== 'CANCELLED')
            .map((p) => p.userId)}
        />
      )}

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(null)}
        destructive
        title={`Remove ${removing?.user.name ?? 'this rider'}?`}
        description="They lose their place on the ride. You can invite them back later."
        confirmLabel="Remove rider"
        loading={updating}
        onConfirm={removeRider}
      />
    </aside>
  )
}

function PersonLink({ member, detail }: { member: RideCrewMember; detail?: string }) {
  return (
    <Link
      href={`/profile/${member.userId}`}
      className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-brand-primary"
    >
      <Avatar className="size-9 shrink-0">
        {member.user.avatar && <AvatarImage src={member.user.avatar} alt="" />}
        <AvatarFallback>{initials(member.user.name)}</AvatarFallback>
      </Avatar>
      <span className="min-w-0">
        <span className="block type-body-dense truncate text-text-primary">{member.user.name}</span>
        {detail && <span className="block type-caption truncate text-text-muted">{detail}</span>}
      </span>
    </Link>
  )
}
