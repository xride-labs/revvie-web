'use client'

import Link from 'next/link'

import { ErrorState } from '@/components/patterns'
import { useGetAccountPreferencesQuery } from '@/features/account/api'

import { RowsSkeleton, SettingsGroup, SwitchRow, usePreferenceSaver } from './setting-rows'

/**
 * Only switches the backend acts on: `pushNotifications` and the four `notify*` topics gate
 * push delivery (backend lib/notificationTopics.ts isPushAllowed; the topic map is mirrored in
 * the row descriptions). `emailNotifications` and `rideReminders` are stored but
 * nothing reads them, so they are not offered here.
 */
export function NotificationsTab() {
  const { data: prefs, error, isLoading, isFetching, refetch } = useGetAccountPreferencesQuery()
  const save = usePreferenceSaver()

  if (isLoading) return <RowsSkeleton rows={5} />
  if (error || !prefs) {
    return (
      <ErrorState
        what="load your notification settings"
        error={error}
        onRetry={refetch}
        retrying={isFetching}
      />
    )
  }

  const pushOff = !prefs.pushNotifications

  return (
    <div className="flex flex-col gap-3">
      <SettingsGroup
        title="Push alerts on your phone"
        description="Sent to the Revvie app. Everything also appears in Notifications, here and in the app, whatever you choose."
      >
        <SwitchRow
          label="Push notifications"
          description="Turn off to stop every push alert, safety (SOS) alerts included."
          checked={prefs.pushNotifications}
          onCheckedChange={(v) => save({ pushNotifications: v }, 'push notifications')}
        />
        <SwitchRow
          label="Rides"
          description="Invites, join requests, starts, cancellations and reminders."
          checked={prefs.notifyRides}
          disabled={pushOff}
          onCheckedChange={(v) => save({ notifyRides: v }, 'ride alerts')}
        />
        <SwitchRow
          label="Clubs"
          description="Club join requests, club invites and club events."
          checked={prefs.notifyClubs}
          disabled={pushOff}
          onCheckedChange={(v) => save({ notifyClubs: v }, 'club alerts')}
        />
        <SwitchRow
          label="Marketplace"
          description="Offers and interest in your listings."
          checked={prefs.notifyMarketplace}
          disabled={pushOff}
          onCheckedChange={(v) => save({ notifyMarketplace: v }, 'marketplace alerts')}
        />
        <SwitchRow
          label="Social"
          description="Messages, new followers, comments, likes and friend requests."
          checked={prefs.notifySocial}
          disabled={pushOff}
          onCheckedChange={(v) => save({ notifySocial: v }, 'social alerts')}
        />
      </SettingsGroup>
      <p className="type-caption text-text-muted">
        SOS alerts are never muted by these topics, only by the main switch.{' '}
        <Link href="/notifications" className="text-brand-primary-text underline-offset-2 hover:underline">
          Open notifications
        </Link>
      </p>
    </div>
  )
}
