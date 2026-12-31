'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChartBarIcon, GearSixIcon, SealCheckIcon } from '@phosphor-icons/react'

import { ConfirmDialog, PageHeader, ShareButton } from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { ClubDetails } from '@/entities/club/model'
import type { ClubViewerAccess } from '@/features/club-console/lib'
import { joinMeta } from '@/features/club-console/lib'

import { ClubLogo } from '../../_components/club-ui'

export type MembershipState = 'member' | 'pending' | 'none'

/**
 * Club identity + the viewer's actions. The cover image is the club's own upload (user
 * content), shown only when there is one. Exactly one filled button: Manage for managers,
 * Join for everyone else.
 */
export function ClubHeader({
  club,
  access,
  membership,
  busy,
  instantJoin,
  onJoin,
  onWithdraw,
  onLeave,
}: {
  club: ClubDetails
  access: ClubViewerAccess
  membership: MembershipState
  busy: boolean
  instantJoin: boolean
  onJoin: () => void
  onWithdraw: () => Promise<boolean>
  onLeave: () => Promise<boolean>
}) {
  const [confirm, setConfirm] = useState<'leave' | 'withdraw' | null>(null)
  const inviteOnly = club.joinPolicy === 'INVITE_ONLY'

  const meta = joinMeta(
    club.location,
    club.clubType,
    club.isPublic ? 'Public' : 'Private',
    access.isOwner ? 'You founded this club' : null,
  )

  let membershipAction: React.ReactNode = null
  if (access.isOwner) {
    membershipAction = null
  } else if (membership === 'member') {
    membershipAction = (
      <Button variant="outline" onClick={() => setConfirm('leave')} disabled={busy}>
        Leave club
      </Button>
    )
  } else if (membership === 'pending') {
    membershipAction = (
      <>
        <Badge tone="info">Request pending</Badge>
        <Button variant="secondary" onClick={() => setConfirm('withdraw')} disabled={busy}>
          Withdraw request
        </Button>
      </>
    )
  } else if (inviteOnly) {
    membershipAction = <Badge tone="neutral">Invite only</Badge>
  } else {
    membershipAction = (
      <Button
        variant={access.canManage ? 'secondary' : 'default'}
        onClick={onJoin}
        loading={busy}
      >
        {instantJoin ? 'Join club' : 'Ask to join'}
      </Button>
    )
  }

  return (
    <>
      {club.coverImage && (
        <img
          src={club.coverImage}
          alt=""
          className="mb-5 aspect-[4/1] w-full rounded-lg border border-border object-cover"
        />
      )}
      <PageHeader
        back={{ href: '/clubs', label: 'Clubs' }}
        title={
          <span className="flex items-center gap-3">
            <ClubLogo name={club.name} image={club.image} className="size-12" />
            <span className="min-w-0 break-words">{club.name}</span>
            {club.verified && (
              <SealCheckIcon
                weight="fill"
                className="size-6 shrink-0 text-brand-primary"
                aria-label="Verified club"
              />
            )}
          </span>
        }
        description={meta}
        actions={
          <>
            {/* Default size: it sits in a row with default-height buttons. */}
            <ShareButton
              url={`/c/${club.id}`}
              title={club.name}
              variant="secondary"
              size="default"
              label="Share"
            />
            {membershipAction}
            {access.canViewAnalytics && (
              <Button asChild variant="secondary">
                <Link href={`/clubs/${club.id}/analytics`}>
                  <ChartBarIcon aria-hidden className="size-[18px]" />
                  Analytics
                </Link>
              </Button>
            )}
            {access.canManage && (
              <Button asChild>
                <Link href={`/clubs/${club.id}/manage`}>
                  <GearSixIcon aria-hidden className="size-[18px]" />
                  Manage
                </Link>
              </Button>
            )}
          </>
        }
      />

      <ConfirmDialog
        open={confirm === 'leave'}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={`Leave ${club.name}?`}
        description="You will lose access to the club's groups and members-only rides. You can ask to join again later."
        confirmLabel="Leave club"
        destructive
        loading={busy}
        onConfirm={async () => {
          if (await onLeave()) setConfirm(null)
        }}
      />
      <ConfirmDialog
        open={confirm === 'withdraw'}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Withdraw your request?"
        description="The managers will no longer see it."
        confirmLabel="Withdraw"
        loading={busy}
        onConfirm={async () => {
          if (await onWithdraw()) setConfirm(null)
        }}
      />
    </>
  )
}
