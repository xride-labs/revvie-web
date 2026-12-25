import { describe, expect, it } from 'vitest'

import {
  PRIVACY_PRESETS,
  applyPreferencePatch,
  detectPrivacyMode,
  pickPrivacyFlags,
} from './privacy-modes'
import {
  accountPreferencesSchema,
  emergencyContactInputSchema,
  emergencyContactListSchema,
  preferencesEnvelopeSchema,
} from './schemas'

describe('privacy presets (mirror of backend/src/lib/privacyModes.ts)', () => {
  it('detects each preset from its own flags', () => {
    for (const mode of ['ghost', 'private', 'social', 'public'] as const) {
      expect(detectPrivacyMode(PRIVACY_PRESETS[mode])).toBe(mode)
    }
  })

  it('treats missing keys as the public defaults', () => {
    expect(detectPrivacyMode({})).toBe('public')
    expect(pickPrivacyFlags(null).profileVisibility).toBe('public')
  })

  it('reports custom as soon as one flag diverges', () => {
    expect(detectPrivacyMode({ ...PRIVACY_PRESETS.social, showBikes: false })).toBe('custom')
  })

  it('pins the preset table', () => {
    expect(PRIVACY_PRESETS.ghost).toMatchObject({
      profileVisibility: 'private',
      allowDMsFrom: 'none',
      discoverable: false,
      ghostMode: true,
    })
    expect(PRIVACY_PRESETS.private).toMatchObject({
      profileVisibility: 'friends',
      showLocation: false,
      showOnLeaderboards: false,
    })
    expect(PRIVACY_PRESETS.social).toMatchObject({
      allowDMsFrom: 'friends',
      activityStreamMode: 'friends',
      showOnLeaderboards: true,
    })
  })
})

describe('applyPreferencePatch', () => {
  const current = { ...PRIVACY_PRESETS.public, privacyMode: 'public' as const, units: 'metric' }

  it('expands a preset', () => {
    const next = applyPreferencePatch(current, { privacyMode: 'ghost' })
    expect(next.privacyMode).toBe('ghost')
    expect(next.profileVisibility).toBe('private')
    expect(next.units).toBe('metric')
  })

  it('lets one explicit flag turn the mode into custom', () => {
    const next = applyPreferencePatch(current, { showBikes: false })
    expect(next.showBikes).toBe(false)
    expect(next.privacyMode).toBe('custom')
  })

  it('keeps statsVisibility in step with showStats', () => {
    const hidden = applyPreferencePatch(current, { showStats: false })
    expect(hidden.statsVisibility).toBe('private')
    const shown = applyPreferencePatch(hidden, { showStats: true })
    expect(shown.statsVisibility).toBe('public')
    expect(shown.privacyMode).toBe('public')
  })
})

describe('account schemas', () => {
  it('parses the GET /account/preferences default object', () => {
    const parsed = preferencesEnvelopeSchema.parse({
      preferences: {
        ...PRIVACY_PRESETS.public,
        privacyMode: 'public',
        sharingPausedUntil: null,
        rideReminders: true,
        serviceReminderKm: 3000,
        darkMode: false,
        units: 'metric',
        openToInvite: true,
        pushNotifications: true,
        emailNotifications: true,
        smsNotifications: false,
        notifyRides: true,
        notifyClubs: true,
        notifyMarketplace: true,
        notifySocial: true,
      },
    })
    expect(parsed.preferences.units).toBe('metric')
    expect(parsed.preferences.privacyMode).toBe('public')
  })

  it('fills defaults for a sparse row', () => {
    const parsed = accountPreferencesSchema.parse({ units: 'imperial' })
    expect(parsed.pushNotifications).toBe(true)
    expect(parsed.units).toBe('imperial')
  })

  it('parses emergency contacts with onRevvie', () => {
    const parsed = emergencyContactListSchema.parse({
      items: [
        {
          id: 'c1',
          userId: 'u1',
          name: 'Asha',
          phone: '+91 98450 00000',
          relationship: null,
          email: null,
          isPrimary: true,
          onRevvie: false,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
    })
    expect(parsed.items[0].isPrimary).toBe(true)
  })

  it('validates contact input like the backend', () => {
    expect(emergencyContactInputSchema.safeParse({ name: 'A', phone: '1234' }).success).toBe(false)
    expect(
      emergencyContactInputSchema.safeParse({ name: 'A', phone: '+91 98450 00000', email: '' })
        .success,
    ).toBe(true)
    expect(
      emergencyContactInputSchema.safeParse({ name: 'A', phone: '98450', email: 'nope' }).success,
    ).toBe(false)
  })
})

describe('formatDistance', () => {
  it('converts and labels', async () => {
    const { formatDistance } = await import('./units')
    expect(formatDistance(0, 'metric')).toBe('0 km')
    expect(formatDistance(5.26, 'metric')).toBe('5.3 km')
    expect(formatDistance(1609.344, 'imperial')).toBe('1,000 mi')
  })
})
