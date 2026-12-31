'use client'

import { useState } from 'react'
import Link from 'next/link'
import { skipToken } from '@reduxjs/toolkit/query'
import {
  FlagIcon,
  GearSixIcon,
  PencilSimpleIcon,
  UserMinusIcon,
  UserPlusIcon,
} from '@phosphor-icons/react'

import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  RowActions,
  SectionHeader,
  ShareButton,
  StatStrip,
} from '@/components/patterns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import type { ClubBadge } from '@/entities/user/model'
import { useGetAccountPreferencesQuery } from '@/features/account/api'
import {
  convertDistance,
  distanceUnitLabel,
  formatDistance,
} from '@/features/account/units'
import { feedApiSlice } from '@/features/feed/api'
import { ReportDialog } from '@/features/reports/components/report-dialog'
import {
  riderProfileApiSlice,
  useGetRiderProfileQuery,
} from '@/features/rider-profile/api'
import type { RiderProfile } from '@/features/rider-profile/schemas'
import {
  useFollowUserMutation,
  useGetMyProfileQuery,
  useUnfollowUserMutation,
} from '@/features/user/api'
import { useAppDispatch } from '@/core/store/hooks'
import { initials } from '@/shared/lib/initials'

function formatJoined(iso: string | null): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return `Joined ${d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`
}

function formatRideDate(iso: string): string {
  const d = new Date(iso)
  if (!iso || Number.isNaN(d.getTime())) return 'Date not set'
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/**
 * `/profile/[id]`: `me` (or the viewer's own id) shows the manager's own profile with edit and
 * settings; any other id shows that rider via `GET /users/:id/public` (privacy applied by the
 * backend). Links into this route always carry a user id.
 */
export function ProfileView({ routeId }: { routeId: string }) {
  const me = useGetMyProfileQuery()
  const myId = me.data?.user.id
  const targetId = routeId === 'me' ? myId : routeId
  const profile = useGetRiderProfileQuery(targetId ?? skipToken)
  const { data: prefs } = useGetAccountPreferencesQuery()
  const units = prefs?.units ?? 'metric'

  const waitingForMe = routeId === 'me' && me.isLoading
  if (
    waitingForMe ||
    profile.isLoading ||
    (!profile.data && !profile.error && !me.error)
  ) {
    return <ProfileSkeleton />
  }

  const error = profile.error ?? (routeId === 'me' ? me.error : undefined)
  if (error || !profile.data) {
    const status = (error as { status?: number } | undefined)?.status
    if (status === 404 || status === 400) {
      return (
        <Page>
          <EmptyState
            art="compass"
            title="Rider not found"
            description="This profile doesn't exist or was deleted."
            action={
              <Button asChild size="sm">
                <Link href="/home">Back to home</Link>
              </Button>
            }
          />
        </Page>
      )
    }
    return (
      <Page>
        <ErrorState
          variant="screen"
          what="load this profile"
          error={error}
          onRetry={() =>
            routeId === 'me' && me.error ? me.refetch() : profile.refetch()
          }
          retrying={profile.isFetching || me.isFetching}
        />
      </Page>
    )
  }

  const p = profile.data
  const isOwn = !!myId && p.id === myId
  const clubs = isOwn ? (me.data?.user.clubs ?? []) : []

  return (
    <Page>
      <ProfileHero profile={p} isOwn={isOwn} />

      {p.restricted ? (
        <EmptyState
          className="mt-5"
          title="This profile is private"
          description="The rider only shares their profile with friends. Friend requests are sent from the Revvie app."
        />
      ) : (
        <>
          <StatStrip
            className="mt-5"
            items={[
              { key: 'rides', label: 'Rides', value: p.stats.totalRides },
              {
                key: 'distance',
                label: 'Distance',
                value: Math.round(convertDistance(p.stats.totalDistance, units)),
                unit: distanceUnitLabel(units),
              },
              { key: 'clubs', label: 'Clubs', value: p.stats.clubsJoined },
              { key: 'badges', label: 'Badges', value: p.stats.badgesEarned },
            ]}
          />
          {!isOwn && (
            <p className="mt-2 type-caption text-text-muted">
              Riders choose what they share, so hidden stats show as 0.
            </p>
          )}

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <RecentRides profile={p} units={units} isOwn={isOwn} />
            <div className="flex flex-col gap-6">
              {isOwn && <ClubsList clubs={clubs} />}
              <BikesList profile={p} isOwn={isOwn} />
              <BadgesList profile={p} />
            </div>
          </div>
        </>
      )}
    </Page>
  )
}

function Page({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6 lg:px-8">{children}</div>
  )
}

function ProfileHero({ profile: p, isOwn }: { profile: RiderProfile; isOwn: boolean }) {
  const name = p.name || p.username || 'Rider'
  const meta = [
    p.username ? `@${p.username}` : null,
    p.location,
    p.levelTitle ? `Level ${p.level ?? '—'} · ${p.levelTitle}` : null,
    formatJoined(p.joinedAt),
  ].filter(Boolean)

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="relative h-28 bg-elevated sm:h-40">
        {p.coverImage && (
          <img
            src={p.coverImage}
            alt=""
            className="absolute inset-0 size-full object-cover"
            decoding="async"
          />
        )}
      </div>
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end">
          <Avatar className="-mt-14 size-24 shrink-0 ring-4 ring-surface sm:-mt-16">
            {p.avatar && <AvatarImage src={p.avatar} alt="" />}
            <AvatarFallback className="font-display text-2xl font-bold">
              {initials(name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h1 className="type-display-lg break-words text-text-primary">{name}</h1>
            {meta.length > 0 && (
              <p className="type-body-dense text-text-secondary">{meta.join(' · ')}</p>
            )}
            {!p.restricted && (
              <p className="mt-1 type-body-dense text-text-secondary">
                <span className="font-display font-bold tabular-nums text-text-primary">
                  {p.followerCount.toLocaleString('en-IN')}
                </span>{' '}
                {p.followerCount === 1 ? 'follower' : 'followers'}
                <span aria-hidden> · </span>
                <span className="font-display font-bold tabular-nums text-text-primary">
                  {p.followingCount.toLocaleString('en-IN')}
                </span>{' '}
                following
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {isOwn ? (
            <>
              <Button asChild variant="secondary" size="sm">
                <Link href="/profile/edit">
                  <PencilSimpleIcon size={18} aria-hidden />
                  Edit profile
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/profile/settings">
                  <GearSixIcon size={18} aria-hidden />
                  Settings
                </Link>
              </Button>
              <ShareButton url={`/u/${p.id}`} title={`${name} on Revvie`} label="Share" />
            </>
          ) : (
            <OtherRiderActions profile={p} name={name} />
          )}
        </div>
      </div>
      {p.bio && !p.restricted && (
        <p className="border-t border-hairline px-4 py-3 type-body whitespace-pre-wrap text-text-primary sm:px-5">
          {p.bio}
        </p>
      )}
    </Card>
  )
}

function OtherRiderActions({
  profile: p,
  name,
}: {
  profile: RiderProfile
  name: string
}) {
  const dispatch = useAppDispatch()
  const [follow, { isLoading: following }] = useFollowUserMutation()
  const [unfollow, { isLoading: unfollowing }] = useUnfollowUserMutation()
  const [confirmUnfollow, setConfirmUnfollow] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)

  const setFollowing = (next: boolean) =>
    dispatch(
      riderProfileApiSlice.util.updateQueryData('getRiderProfile', p.id, (draft) => {
        if (draft.isFollowing === next) return
        draft.isFollowing = next
        draft.followerCount = Math.max(0, draft.followerCount + (next ? 1 : -1))
      }),
    )

  const handleFollow = async () => {
    const patch = setFollowing(true)
    try {
      await follow(p.id).unwrap()
      dispatch(feedApiSlice.util.invalidateTags([{ type: 'Feed', id: 'GLOBAL' }]))
      toast.success(`Following ${name}`, {
        description: 'Their posts now show in your feed.',
      })
    } catch (err) {
      patch.undo()
      toast.error(
        (err as { message?: string })?.message ?? `Couldn't follow ${name}. Try again.`,
      )
    }
  }

  const handleUnfollow = async () => {
    const patch = setFollowing(false)
    try {
      await unfollow(p.id).unwrap()
      dispatch(feedApiSlice.util.invalidateTags([{ type: 'Feed', id: 'GLOBAL' }]))
      setConfirmUnfollow(false)
    } catch {
      patch.undo()
      toast.error(`Couldn't unfollow ${name}. Try again.`)
    }
  }

  return (
    <>
      {!p.restricted &&
        (p.isFollowing ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirmUnfollow(true)}
            aria-label={`Following ${name}. Unfollow`}
          >
            <UserMinusIcon size={18} aria-hidden />
            Following
          </Button>
        ) : (
          <Button size="sm" onClick={handleFollow} loading={following}>
            <UserPlusIcon size={18} aria-hidden />
            Follow
          </Button>
        ))}
      <ShareButton url={`/u/${p.id}`} title={`${name} on Revvie`} />
      <RowActions
        label={`More actions for ${name}`}
        actions={[
          { label: 'Report rider', icon: FlagIcon, onSelect: () => setReportOpen(true) },
        ]}
      />
      <ConfirmDialog
        open={confirmUnfollow}
        onOpenChange={setConfirmUnfollow}
        title={`Unfollow ${name}?`}
        description="Their posts stop showing in your feed. They aren't told."
        confirmLabel="Unfollow"
        loading={unfollowing}
        onConfirm={handleUnfollow}
      />
      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        targetType="user"
        targetId={p.id}
        subject={name}
      />
    </>
  )
}

function RecentRides({
  profile: p,
  units,
  isOwn,
}: {
  profile: RiderProfile
  units: 'metric' | 'imperial'
  isOwn: boolean
}) {
  return (
    <section aria-labelledby="recent-rides">
      <SectionHeader
        id="recent-rides"
        title="Recent rides"
        description={isOwn ? 'Your last five completed rides.' : 'Last five completed rides they share.'}
      />
      {p.recentRides.length === 0 ? (
        <EmptyState
          className="mt-3"
          title="No completed rides to show"
          description={
            isOwn
              ? 'Rides you finish in the app appear here.'
              : "Finished rides appear here once they're shared."
          }
        />
      ) : (
        <Card padding="none" className="mt-3 overflow-hidden">
          <ul className="divide-y divide-hairline">
            {p.recentRides.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/rides/${encodeURIComponent(r.id)}`}
                  className="flex min-h-14 flex-col justify-center gap-0.5 px-4 py-3 transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary"
                >
                  <span className="type-title-sm text-text-primary">{r.title}</span>
                  <span className="type-caption tabular-nums text-text-secondary">
                    {formatRideDate(r.date)} · {formatDistance(r.distance, units)} ·{' '}
                    {r.participants} {r.participants === 1 ? 'rider' : 'riders'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  )
}

function BikesList({ profile: p, isOwn }: { profile: RiderProfile; isOwn: boolean }) {
  return (
    <section aria-labelledby="bikes">
      <SectionHeader id="bikes" title="Bikes" as="h2" />
      {p.bikes.length === 0 ? (
        <p className="mt-2 type-body-dense text-text-muted">
          {isOwn ? 'Add your bikes in the Revvie app garage.' : 'No bikes shared.'}
        </p>
      ) : (
        <Card padding="none" className="mt-3 overflow-hidden">
          <ul className="divide-y divide-hairline">
            {p.bikes.map((b) => (
              <li
                key={b.id}
                className="flex min-h-14 items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="type-title-sm text-text-primary">
                    {[b.year, b.make, b.model].filter(Boolean).join(' ')}
                  </p>
                  {b.type && (
                    <p className="type-caption capitalize text-text-secondary">
                      {b.type.toLowerCase().replace(/_/g, ' ')}
                    </p>
                  )}
                </div>
                {b.isPrimary && (
                  <Badge tone="neutral" size="sm">
                    Primary
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  )
}

function BadgesList({ profile: p }: { profile: RiderProfile }) {
  return (
    <section aria-labelledby="badges">
      <SectionHeader id="badges" title="Badges" as="h2" />
      {p.badges.length === 0 ? (
        <p className="mt-2 type-body-dense text-text-muted">No badges earned yet.</p>
      ) : (
        <Card padding="none" className="mt-3 overflow-hidden">
          <ul className="divide-y divide-hairline">
            {p.badges.map((b) => (
              <li
                key={b.id}
                className="flex min-h-12 flex-col justify-center px-4 py-2.5"
              >
                <span className="type-title-sm text-text-primary">{b.title}</span>
                {b.category && (
                  <span className="type-caption capitalize text-text-secondary">
                    {b.category.toLowerCase().replace(/_/g, ' ')}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  )
}

function ClubsList({ clubs }: { clubs: ClubBadge[] }) {
  return (
    <section aria-labelledby="clubs">
      <SectionHeader id="clubs" title="Your clubs" as="h2" />
      {clubs.length === 0 ? (
        <p className="mt-2 type-body-dense text-text-muted">
          You haven&apos;t joined a club yet.
        </p>
      ) : (
        <Card padding="none" className="mt-3 overflow-hidden">
          <ul className="divide-y divide-hairline">
            {clubs.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/clubs/${encodeURIComponent(c.id)}`}
                  className="flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary"
                >
                  <Avatar className="size-9 rounded-sm">
                    {c.logo && <AvatarImage src={c.logo} alt="" />}
                    <AvatarFallback className="rounded-sm text-xs">
                      {initials(c.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate type-title-sm text-text-primary">
                      {c.name}
                    </span>
                    <span className="block type-caption tabular-nums text-text-secondary">
                      {c.role.charAt(0) + c.role.slice(1).toLowerCase()} ·{' '}
                      {c.memberCount.toLocaleString('en-IN')}{' '}
                      {c.memberCount === 1 ? 'member' : 'members'}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  )
}

function ProfileSkeleton() {
  return (
    <Page>
      <Card
        padding="none"
        className="overflow-hidden"
        aria-busy="true"
        aria-label="Loading profile"
      >
        <Skeleton className="h-28 rounded-none sm:h-40" />
        <div className="flex items-end gap-3 p-4 sm:p-5">
          <Skeleton className="-mt-14 size-24 rounded-full ring-4 ring-surface" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-8 w-48 rounded-[8px]" />
            <Skeleton className="h-4 w-64 rounded-xs" />
          </div>
        </div>
      </Card>
      <Skeleton className="mt-5 h-[104px] rounded-lg" />
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <SkeletonText lines={4} />
        </Card>
        <Card>
          <SkeletonText lines={3} />
        </Card>
      </div>
    </Page>
  )
}
