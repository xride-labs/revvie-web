/**
 * Privacy modes, mirrored from `backend/src/lib/privacyModes.ts` (and mobile's identical copy).
 * The server is the authority: a PATCH with `privacyMode` expands the preset server-side and the
 * stored mode is always recomputed from the flags. This copy exists so the settings screen can
 * update optimistically and explain each mode; `privacy-modes.test.ts` pins the table.
 */

export type ProfileVisibility = 'public' | 'friends' | 'private'
export type DmAudience = 'everyone' | 'friends' | 'none'
export type FriendRequestAudience = 'everyone' | 'none'
export type PresetMode = 'ghost' | 'private' | 'social' | 'public'
export type PrivacyMode = PresetMode | 'custom'

export interface PrivacyFlags {
  profileVisibility: ProfileVisibility
  allowDMsFrom: DmAudience
  allowFriendRequestsFrom: FriendRequestAudience
  showLocation: boolean
  showBikes: boolean
  showStats: boolean
  ghostMode: boolean
  activityStreamMode: 'off' | 'ask' | 'friends' | 'public'
  statsVisibility: 'public' | 'friends' | 'private'
  streakEnabled: boolean
  discoverable: boolean
  showOnLeaderboards: boolean
  defaultRidePrivacy: 'public' | 'friends' | 'private'
  showOnlineStatus: boolean
  showReadReceipts: boolean
  allowTagsFrom: 'everyone' | 'friends' | 'none'
}

export const PRIVACY_FLAG_KEYS = [
  'profileVisibility',
  'allowDMsFrom',
  'allowFriendRequestsFrom',
  'showLocation',
  'showBikes',
  'showStats',
  'ghostMode',
  'activityStreamMode',
  'statsVisibility',
  'streakEnabled',
  'discoverable',
  'showOnLeaderboards',
  'defaultRidePrivacy',
  'showOnlineStatus',
  'showReadReceipts',
  'allowTagsFrom',
] as const satisfies ReadonlyArray<keyof PrivacyFlags>

export const PRESET_MODES: readonly PresetMode[] = ['ghost', 'private', 'social', 'public']

export const PRIVACY_PRESETS: Record<PresetMode, PrivacyFlags> = {
  ghost: {
    profileVisibility: 'private',
    allowDMsFrom: 'none',
    allowFriendRequestsFrom: 'none',
    showLocation: false,
    showBikes: false,
    showStats: false,
    ghostMode: true,
    activityStreamMode: 'off',
    statsVisibility: 'private',
    streakEnabled: true,
    discoverable: false,
    showOnLeaderboards: false,
    defaultRidePrivacy: 'private',
    showOnlineStatus: false,
    showReadReceipts: false,
    allowTagsFrom: 'none',
  },
  private: {
    profileVisibility: 'friends',
    allowDMsFrom: 'friends',
    allowFriendRequestsFrom: 'everyone',
    showLocation: false,
    showBikes: true,
    showStats: true,
    ghostMode: false,
    activityStreamMode: 'off',
    statsVisibility: 'friends',
    streakEnabled: true,
    discoverable: true,
    showOnLeaderboards: false,
    defaultRidePrivacy: 'friends',
    showOnlineStatus: false,
    showReadReceipts: true,
    allowTagsFrom: 'friends',
  },
  social: {
    profileVisibility: 'public',
    allowDMsFrom: 'friends',
    allowFriendRequestsFrom: 'everyone',
    showLocation: true,
    showBikes: true,
    showStats: true,
    ghostMode: false,
    activityStreamMode: 'friends',
    statsVisibility: 'public',
    streakEnabled: true,
    discoverable: true,
    showOnLeaderboards: true,
    defaultRidePrivacy: 'friends',
    showOnlineStatus: true,
    showReadReceipts: true,
    allowTagsFrom: 'friends',
  },
  public: {
    profileVisibility: 'public',
    allowDMsFrom: 'everyone',
    allowFriendRequestsFrom: 'everyone',
    showLocation: true,
    showBikes: true,
    showStats: true,
    ghostMode: false,
    activityStreamMode: 'public',
    statsVisibility: 'public',
    streakEnabled: true,
    discoverable: true,
    showOnLeaderboards: true,
    defaultRidePrivacy: 'public',
    showOnlineStatus: true,
    showReadReceipts: true,
    allowTagsFrom: 'everyone',
  },
}

export const PRIVACY_MODE_META: Record<
  PrivacyMode,
  { label: string; tagline: string; promise: string }
> = {
  ghost: {
    label: 'Ghost',
    tagline: 'Just me',
    promise: 'Ride completely off the radar. Nothing is shared and nobody can find you.',
  },
  private: {
    label: 'Private',
    tagline: 'Close circle',
    promise: 'Only friends see your profile and rides. Nothing is posted publicly.',
  },
  social: {
    label: 'Social',
    tagline: 'Club rider',
    promise: 'Friends and clubs see your rides. You show up on leaderboards.',
  },
  public: {
    label: 'Public',
    tagline: 'Open road',
    promise: 'Anyone on Revvie can find you, see your rides and message you.',
  },
  custom: {
    label: 'Custom',
    tagline: 'Your mix',
    promise: 'You tuned the individual settings below.',
  },
}

export function isPresetMode(value: unknown): value is PresetMode {
  return typeof value === 'string' && (PRESET_MODES as readonly string[]).includes(value)
}

type LooseFlags = Partial<Record<keyof PrivacyFlags, unknown>>

/** Missing keys fall back to the "public" preset (the column defaults), as on the server. */
export function pickPrivacyFlags(prefs: LooseFlags | null | undefined): PrivacyFlags {
  const out: Record<string, unknown> = { ...PRIVACY_PRESETS.public }
  if (prefs) {
    for (const key of PRIVACY_FLAG_KEYS) {
      const v = prefs[key]
      if (v !== undefined && v !== null) out[key] = v
    }
  }
  return out as unknown as PrivacyFlags
}

/** The preset whose flags exactly equal `prefs`, otherwise "custom". */
export function detectPrivacyMode(prefs: LooseFlags | null | undefined): PrivacyMode {
  const flags = pickPrivacyFlags(prefs)
  for (const mode of PRESET_MODES) {
    const preset = PRIVACY_PRESETS[mode]
    if (PRIVACY_FLAG_KEYS.every((k) => preset[k] === flags[k])) return mode
  }
  return 'custom'
}

/**
 * Client mirror of the server's `resolvePreferencePatch`, used for the optimistic cache update
 * only (the PATCH response replaces it): a preset expands to its flags, explicit flags win,
 * showStats and statsVisibility stay consistent, and the mode is recomputed from the result.
 */
export function applyPreferencePatch<T extends LooseFlags & { privacyMode?: unknown }>(
  current: T,
  patch: LooseFlags & { privacyMode?: PrivacyMode },
): T & { privacyMode: PrivacyMode } {
  const { privacyMode: requested, ...explicit } = patch
  const defined = Object.fromEntries(
    Object.entries(explicit).filter(([, v]) => v !== undefined),
  ) as LooseFlags
  const fromPreset = isPresetMode(requested) ? PRIVACY_PRESETS[requested] : {}
  const merged: Record<string, unknown> = { ...current, ...fromPreset, ...defined }

  const touchedStats = defined.showStats !== undefined
  const touchedVis = defined.statsVisibility !== undefined
  if (touchedVis && !touchedStats) {
    merged.showStats = merged.statsVisibility !== 'private'
  } else if (touchedStats && !touchedVis) {
    const base = pickPrivacyFlags(current)
    merged.statsVisibility = merged.showStats
      ? base.statsVisibility === 'private'
        ? 'public'
        : base.statsVisibility
      : 'private'
  }
  merged.privacyMode = detectPrivacyMode(merged as LooseFlags)
  return merged as T & { privacyMode: PrivacyMode }
}
