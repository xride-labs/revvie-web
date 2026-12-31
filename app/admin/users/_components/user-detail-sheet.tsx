'use client'

import { PencilSimpleIcon } from '@phosphor-icons/react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState, KeyValueList, type KeyValueItem } from '@/components/patterns'
import type { AdminUserDetails } from '@/entities/admin/model'
import { initials } from '@/shared/lib/initials'

import { STATUS_LABEL, rolesText } from '../_lib/constants'

const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const num = (n: number | null | undefined) =>
  n === null || n === undefined ? null : n.toLocaleString('en-IN')
const onOff = (v: boolean | undefined) => (v === undefined ? null : v ? 'On' : 'Off')
const yesNo = (v: boolean | undefined) => (v === undefined ? null : v ? 'Yes' : 'No')
const date = (v: string | null | undefined) => (v ? dateFmt.format(new Date(v)) : null)

function Section({ title, items }: { title: string; items: KeyValueItem[] }) {
  return (
    <section className="flex flex-col">
      <h3 className="pt-2 type-label text-text-muted">{title}</h3>
      <KeyValueList items={items} columns={2} />
    </section>
  )
}

/**
 * Read-only account detail (`GET /admin/users/:id`), in a right side sheet so the list stays
 * in place. Edit opens the same form as the row action.
 */
export function UserDetailSheet({
  open,
  onOpenChange,
  details,
  loading,
  error,
  onRetry,
  retrying,
  canEdit,
  onEdit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  details: AdminUserDetails | undefined
  loading: boolean
  error: unknown
  onRetry: () => void
  retrying: boolean
  canEdit: boolean
  onEdit: () => void
}) {
  const d = details
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[520px]">
        <SheetHeader className="pb-4">
          {d && !loading ? (
            <div className="flex items-center gap-3">
              <Avatar className="size-12">
                {d.image && <AvatarImage src={d.image} alt="" />}
                <AvatarFallback>{initials(d.name || d.email)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <SheetTitle className="truncate">{d.name || 'No name'}</SheetTitle>
                <SheetDescription className="truncate">
                  {[d.username && `@${d.username}`, d.email].filter(Boolean).join(' · ') || '—'}
                </SheetDescription>
              </div>
            </div>
          ) : (
            <>
              <SheetTitle>User details</SheetTitle>
              <SheetDescription>Profile, activity and preferences</SheetDescription>
            </>
          )}
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
          {loading ? (
            <div className="flex flex-col gap-3" role="status" aria-label="Loading user">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-sm" />
              ))}
            </div>
          ) : error ? (
            <ErrorState
              variant="inline"
              what="load this user"
              error={error}
              onRetry={onRetry}
              retrying={retrying}
            />
          ) : d ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={d.status === 'active' ? 'neutral' : 'warning'}>
                  {STATUS_LABEL[d.status]}
                </Badge>
                <span className="type-caption text-text-muted">
                  Joined {date(d.createdAt)} · {rolesText(d.roles)}
                </span>
              </div>
              <Section
                title="Account"
                items={[
                  { label: 'User ID', value: d.id, copyable: d.id, mono: true },
                  { label: 'Email', value: d.email, copyable: d.email ?? undefined },
                  { label: 'Email verified', value: yesNo(d.emailVerified) },
                  { label: 'Phone', value: d.phone },
                  { label: 'Phone verified', value: yesNo(d.phoneVerified) },
                  { label: 'Subscription', value: d.subscriptionTier },
                  { label: 'Onboarding', value: d.onboardingCompleted ? 'Completed' : 'Not finished' },
                  { label: 'Last active', value: date(d.lastActive) },
                ]}
              />
              <Section
                title="Profile"
                items={[
                  { label: 'Location', value: d.location },
                  { label: 'Activity level', value: d.activityLevel },
                  { label: 'Date of birth', value: date(d.dob) },
                  { label: 'Blood type', value: d.bloodType },
                  { label: 'Interests', value: d.interests.length ? d.interests.join(', ') : null },
                  { label: 'Bio', value: d.bio },
                ]}
              />
              <Section
                title="Riding"
                items={[
                  { label: 'Rides', value: num(d.rideStats?.totalRides) },
                  {
                    label: 'Distance',
                    value: d.rideStats ? `${num(Math.round(d.rideStats.totalDistanceKm))} km` : null,
                  },
                  {
                    label: 'Longest ride',
                    value: d.rideStats ? `${num(Math.round(d.rideStats.longestRideKm))} km` : null,
                  },
                  { label: 'Level', value: `${d.level} · ${d.levelTitle}` },
                  { label: 'XP', value: num(d.xpPoints) },
                  { label: 'Reputation', value: d.reputationScore?.toFixed(1) },
                ]}
              />
              <Section
                title="Activity"
                items={[
                  { label: 'Rides created', value: num(d.counts.createdRides) },
                  { label: 'Rides joined', value: num(d.counts.rideParticipations) },
                  { label: 'Clubs created', value: num(d.counts.createdClubs) },
                  { label: 'Club memberships', value: num(d.counts.clubMemberships) },
                  { label: 'Posts', value: num(d.counts.posts) },
                  { label: 'Comments', value: num(d.counts.comments) },
                  { label: 'Listings', value: num(d.counts.marketplaceListings) },
                  { label: 'Events joined', value: num(d.counts.eventParticipations) },
                  { label: 'Followers', value: num(d.counts.followers) },
                  { label: 'Following', value: num(d.counts.following) },
                ]}
              />
              <Section
                title="Safety"
                items={[
                  { label: 'Helmet verified', value: yesNo(d.helmetVerified) },
                  { label: 'Last safety check', value: date(d.lastSafetyCheck) },
                  {
                    label: 'Emergency contacts',
                    value: d.emergencyContacts.length
                      ? d.emergencyContacts
                          .map(
                            (c) =>
                              `${c.name}${c.relationship ? ` (${c.relationship})` : ''}${c.isPrimary ? ', primary' : ''}`,
                          )
                          .join('; ')
                      : 'None',
                  },
                ]}
              />
              <Section
                title="Preferences"
                items={[
                  { label: 'Units', value: d.preferences?.units },
                  { label: 'Profile visibility', value: d.preferences?.profileVisibility },
                  { label: 'Push notifications', value: onOff(d.preferences?.pushNotifications) },
                  { label: 'Email notifications', value: onOff(d.preferences?.emailNotifications) },
                  { label: 'Unread notifications', value: num(d.unreadNotifications) },
                  {
                    label: 'Badges',
                    value: d.badges.length ? d.badges.map((b) => b.badge.title).join(', ') : 'None',
                  },
                ]}
              />
            </div>
          ) : null}
        </div>

        {d && !loading && canEdit && (
          <SheetFooter>
            <Button variant="secondary" onClick={onEdit}>
              <PencilSimpleIcon size={18} aria-hidden />
              Edit user
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  )
}
