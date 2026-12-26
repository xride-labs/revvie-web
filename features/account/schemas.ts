import { z } from 'zod'

/**
 * `GET/PATCH /account/preferences` → `{ preferences }`. Transcribed from the backend's
 * `updatePreferencesSchema` (validators/schemas.ts) and the GET default object. Only the keys
 * the web settings screen reads are typed; the rest pass through (`loose`).
 */
export const accountPreferencesSchema = z
  .object({
    privacyMode: z.enum(['ghost', 'private', 'social', 'public', 'custom']).default('public'),
    profileVisibility: z.enum(['public', 'friends', 'private']).default('public'),
    allowDMsFrom: z.enum(['everyone', 'friends', 'none']).default('everyone'),
    allowFriendRequestsFrom: z.enum(['everyone', 'none']).default('everyone'),
    showLocation: z.boolean().default(true),
    showBikes: z.boolean().default(true),
    showStats: z.boolean().default(true),
    statsVisibility: z.enum(['public', 'friends', 'private']).optional(),
    discoverable: z.boolean().default(true),
    showOnLeaderboards: z.boolean().default(true),
    pushNotifications: z.boolean().default(true),
    notifyRides: z.boolean().default(true),
    notifyClubs: z.boolean().default(true),
    notifyMarketplace: z.boolean().default(true),
    notifySocial: z.boolean().default(true),
    units: z.enum(['metric', 'imperial']).default('metric'),
  })
  .loose()

export const preferencesEnvelopeSchema = z.object({ preferences: accountPreferencesSchema })

/** Keys the web settings screen is allowed to write. Each one has a backend consumer. */
export type PreferencePatch = Partial<
  Pick<
    AccountPreferences,
    | 'privacyMode'
    | 'profileVisibility'
    | 'allowDMsFrom'
    | 'allowFriendRequestsFrom'
    | 'showLocation'
    | 'showBikes'
    | 'showStats'
    | 'discoverable'
    | 'showOnLeaderboards'
    | 'pushNotifications'
    | 'notifyRides'
    | 'notifyClubs'
    | 'notifyMarketplace'
    | 'notifySocial'
    | 'units'
  >
>

/** `GET /account/emergency-contacts` items (plus `onRevvie`, best effort). */
export const emergencyContactSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    phone: z.string(),
    relationship: z.string().nullable().default(null),
    email: z.string().nullable().default(null),
    isPrimary: z.boolean().default(false),
    onRevvie: z.boolean().optional(),
    createdAt: z.string().optional(),
  })
  .loose()

export const emergencyContactListSchema = z.object({
  items: z.array(emergencyContactSchema),
})

/** Mirrors the backend `emergencyContactBodySchema` so the form fails before the request. */
export const emergencyContactInputSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(120, 'Keep the name under 120 characters'),
  phone: z
    .string()
    .trim()
    .min(5, 'Enter a phone number they answer')
    .max(30, 'That phone number is too long')
    .regex(/^[+\d][\d\s()-]*$/, 'Use digits, spaces, brackets, dashes and a leading +'),
  relationship: z.string().trim().max(60, 'Keep it under 60 characters').optional(),
  email: z.union([z.string().trim().toLowerCase().email('Enter a valid email'), z.literal('')]).optional(),
  isPrimary: z.boolean().optional(),
})

export type AccountPreferences = z.infer<typeof accountPreferencesSchema>
export type EmergencyContact = z.infer<typeof emergencyContactSchema>
export type EmergencyContactInput = z.infer<typeof emergencyContactInputSchema>
