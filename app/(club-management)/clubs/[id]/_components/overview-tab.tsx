import Link from 'next/link'

import { EmptyState, KeyValueList, SectionHeader } from '@/components/patterns'
import { Card } from '@/components/ui/card'
import type { ClubDetails } from '@/entities/club/model'
import { formatDate, formatDateTime, formatNumber, joinMeta } from '@/features/club-console/lib'

import { JOIN_POLICY_LABEL, clubUpcomingRide } from './club-extras'

/** About text, club facts and the next planned ride (all from `GET /clubs/:id`). */
export function OverviewTab({ club }: { club: ClubDetails }) {
  const upcoming = clubUpcomingRide(club)

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card padding="lg" className="gap-4">
        <SectionHeader title="About" as="h2" />
        {club.description?.trim() ? (
          <p className="type-body max-w-[68ch] whitespace-pre-line text-text-primary">
            {club.description}
          </p>
        ) : (
          <p className="type-body-dense text-text-secondary">No description yet.</p>
        )}
        <div className="border-t border-hairline pt-4">
          <KeyValueList
            columns={2}
            items={[
              { label: 'Home base', value: club.location || '—' },
              { label: 'Type', value: club.clubType || '—' },
              { label: 'Visibility', value: club.isPublic ? 'Public' : 'Private' },
              {
                label: 'Joining',
                // A private club reviews every request, so "Open" there is by application.
                value:
                  JOIN_POLICY_LABEL[
                    !club.isPublic && club.joinPolicy === 'OPEN' ? 'APPLICATION' : club.joinPolicy
                  ] ?? '—',
              },
              { label: 'Riding licence', value: club.requiresLicense ? 'Required' : 'Not required' },
              {
                label: 'Founder',
                value: club.owner?.id ? (
                  <Link
                    href={`/profile/${club.owner.id}`}
                    className="text-brand-primary-text hover:underline hover:underline-offset-4"
                  >
                    {club.owner.name || 'Unnamed rider'}
                  </Link>
                ) : (
                  '—'
                ),
              },
              { label: 'On Revvie since', value: formatDate(club.createdAt) },
            ]}
          />
        </div>
      </Card>

      <Card padding="lg" className="gap-3 self-start">
        <SectionHeader title="Next ride" as="h2" />
        {upcoming ? (
          <div className="flex flex-col gap-1">
            <Link
              href={`/rides/${upcoming.id}`}
              className="w-fit type-title text-text-primary hover:underline hover:underline-offset-4"
            >
              {upcoming.title}
            </Link>
            <p className="type-body-dense text-text-secondary">
              {joinMeta(
                formatDateTime(upcoming.scheduledAt),
                upcoming.startLocation,
                upcoming.participants !== null
                  ? `${formatNumber(upcoming.participants)} riding`
                  : null,
              )}
            </p>
          </div>
        ) : (
          <EmptyState
            bare
            className="px-0 py-4"
            title="No ride planned"
            description="Planned rides with a future date show up here."
          />
        )}
      </Card>
    </div>
  )
}
