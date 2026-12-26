'use client'

import { useId } from 'react'

import { ErrorState } from '@/components/patterns'
import { useGetAccountPreferencesQuery } from '@/features/account/api'
import {
  PRESET_MODES,
  PRIVACY_MODE_META,
  type PresetMode,
} from '@/features/account/privacy-modes'
import { cn } from '@/lib/utils'

import {
  RowsSkeleton,
  SelectRow,
  SettingsGroup,
  SwitchRow,
  usePreferenceSaver,
} from './setting-rows'

const VISIBILITY = [
  { value: 'public', label: 'Everyone' },
  { value: 'friends', label: 'Friends only' },
  { value: 'private', label: 'Only me' },
] as const

const DMS = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'friends', label: 'Friends only' },
  { value: 'none', label: 'No one' },
] as const

const FRIEND_REQUESTS = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'none', label: 'No one' },
] as const

export function PrivacyTab() {
  const { data: prefs, error, isLoading, isFetching, refetch } = useGetAccountPreferencesQuery()
  const save = usePreferenceSaver()
  const groupId = useId()

  if (isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <RowsSkeleton rows={4} />
        <RowsSkeleton rows={3} />
      </div>
    )
  }
  if (error || !prefs) {
    return (
      <ErrorState what="load your privacy settings" error={error} onRetry={refetch} retrying={isFetching} />
    )
  }

  const mode = prefs.privacyMode

  return (
    <div className="flex flex-col gap-5">
      <SettingsGroup
        title="Privacy mode"
        description="A quick preset for everything below. Picking one resets the individual settings to match it."
      >
        <div role="radiogroup" aria-labelledby={`${groupId}-label`} className="divide-y divide-hairline">
          <span id={`${groupId}-label`} className="sr-only">
            Privacy mode
          </span>
          {PRESET_MODES.map((m: PresetMode) => {
            const meta = PRIVACY_MODE_META[m]
            const id = `${groupId}-${m}`
            const checked = mode === m
            return (
              <label
                key={m}
                htmlFor={id}
                className={cn(
                  'flex min-h-16 cursor-pointer items-start gap-3 px-4 py-3 transition-colors hover:bg-elevated sm:px-5',
                  checked && 'bg-brand-primary-soft hover:bg-brand-primary-soft',
                )}
              >
                <input
                  id={id}
                  type="radio"
                  name={`${groupId}-mode`}
                  value={m}
                  checked={checked}
                  onChange={() => save({ privacyMode: m }, 'your privacy mode')}
                  className="mt-1 size-4 shrink-0 accent-brand-primary-fill"
                />
                <span className="min-w-0">
                  <span className="type-title-sm text-text-primary">
                    {meta.label}
                    <span className="font-sans font-normal text-text-secondary"> · {meta.tagline}</span>
                  </span>
                  <span className="block type-caption text-text-secondary">{meta.promise}</span>
                </span>
              </label>
            )
          })}
        </div>
        {mode === 'custom' && (
          <p className="px-4 py-3 type-body-dense text-text-secondary sm:px-5">
            <span className="font-display font-semibold text-text-primary">Custom.</span>{' '}
            {PRIVACY_MODE_META.custom.promise}
          </p>
        )}
      </SettingsGroup>

      <SettingsGroup title="Who can reach you">
        <SelectRow
          label="Who can see your profile"
          value={prefs.profileVisibility}
          options={VISIBILITY}
          onValueChange={(v) => save({ profileVisibility: v }, 'profile visibility')}
        />
        <SelectRow
          label="Who can message you"
          description="Messages are in the Revvie app."
          value={prefs.allowDMsFrom}
          options={DMS}
          onValueChange={(v) => save({ allowDMsFrom: v }, 'who can message you')}
        />
        <SelectRow
          label="Who can send friend requests"
          value={prefs.allowFriendRequestsFrom}
          options={FRIEND_REQUESTS}
          onValueChange={(v) => save({ allowFriendRequestsFrom: v }, 'friend requests')}
        />
      </SettingsGroup>

      <SettingsGroup title="What you share">
        <SwitchRow
          label="Show my city"
          description="The location on your profile."
          checked={prefs.showLocation}
          onCheckedChange={(v) => save({ showLocation: v }, 'location sharing')}
        />
        <SwitchRow
          label="Show my bikes"
          checked={prefs.showBikes}
          onCheckedChange={(v) => save({ showBikes: v }, 'bike sharing')}
        />
        <SwitchRow
          label="Show my ride stats"
          description="Rides, distance, clubs and badges on your profile."
          checked={prefs.showStats}
          onCheckedChange={(v) => save({ showStats: v }, 'stats sharing')}
        />
        <SwitchRow
          label="Appear in search and nearby riders"
          checked={prefs.discoverable}
          onCheckedChange={(v) => save({ discoverable: v }, 'discoverability')}
        />
        <SwitchRow
          label="Show me on leaderboards"
          checked={prefs.showOnLeaderboards}
          onCheckedChange={(v) => save({ showOnLeaderboards: v }, 'leaderboards')}
        />
      </SettingsGroup>
    </div>
  )
}
