'use client'

import Link from 'next/link'
import { ArrowSquareOutIcon } from '@phosphor-icons/react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeyValueList } from '@/components/patterns'
import type { AdminClubRow } from '@/features/admin/api/moderation'
import { initials } from '@/shared/lib/initials'

import { AdminDetailSheet } from '../../_components/admin-detail-sheet'
import { formatCount, formatDate, humanize } from '../../_lib/moderation'
import { useConsumerHref } from '@/components/admin/admin-viewer'

/** Club record from the list row, with verify and feature as actions. */
export function ClubDetailSheet({
  club,
  onOpenChange,
  onToggleVerified,
  onToggleFeatured,
  busy,
}: {
  club: AdminClubRow | null
  onOpenChange: (open: boolean) => void
  onToggleVerified: (club: AdminClubRow) => void
  onToggleFeatured: (club: AdminClubRow) => void
  busy: boolean
}) {
  const toConsumer = useConsumerHref()
  if (!club) return <AdminDetailSheet open={false} onOpenChange={onOpenChange} title="" />
  const members = club._count?.members ?? club.memberCount
  return (
    <AdminDetailSheet
      open
      onOpenChange={onOpenChange}
      title={club.name}
      description={club.location || 'No location set'}
      leading={
        <Avatar className="size-12">
          {club.image && <AvatarImage src={club.image} alt="" />}
          <AvatarFallback>{initials(club.name)}</AvatarFallback>
        </Avatar>
      }
      badges={
        <>
          <Badge tone={club.verified ? 'brand' : 'neutral'} size="sm">
            {club.verified ? 'Verified' : 'Not verified'}
          </Badge>
          {club.isFeatured && (
            <Badge tone="neutral" appearance="outline" size="sm">
              Featured
            </Badge>
          )}
        </>
      }
      footer={
        <>
          <Button variant="secondary" asChild>
            <Link href={toConsumer(`/clubs/${club.id}`)}>
              <ArrowSquareOutIcon size={18} aria-hidden />
              Open club page
            </Link>
          </Button>
          <Button
            variant="secondary"
            onClick={() => onToggleFeatured(club)}
            disabled={busy}
          >
            {club.isFeatured ? 'Stop featuring' : 'Feature'}
          </Button>
          <Button
            variant={club.verified ? 'secondary' : 'default'}
            onClick={() => onToggleVerified(club)}
            disabled={busy}
          >
            {club.verified ? 'Remove verification' : 'Verify club'}
          </Button>
        </>
      }
    >
      {club.description && (
        <p className="whitespace-pre-line type-body-dense text-text-secondary">
          {club.description}
        </p>
      )}
      <KeyValueList
        columns={2}
        items={[
          { label: 'Owner', value: club.owner?.name || null },
          { label: 'Members', value: formatCount(members) },
          { label: 'Type', value: club.clubType ? humanize(club.clubType) : null },
          { label: 'Visibility', value: club.isPublic ? 'Public' : 'Private' },
          { label: 'Trophies', value: formatCount(club.trophyCount) },
          { label: 'Reputation', value: formatCount(club.reputation) },
          { label: 'Established', value: formatDate(club.establishedAt) },
          { label: 'Created', value: formatDate(club.createdAt) },
          { label: 'Club ID', value: club.id, copyable: club.id, mono: true },
        ]}
      />
    </AdminDetailSheet>
  )
}
