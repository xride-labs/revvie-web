import { z } from 'zod'

/**
 * "Request an invite" posts to the existing launch-interest intake: the XRide Labs Google Form
 * whose responses sheet the admin "Launch interest" page shows (GOOGLE_FORM_RESPONSES_URL).
 * There is no backend endpoint for invite requests; this form IS the intake.
 *
 * The form ID and entry IDs below belong together. If the form is ever replaced, read the new
 * IDs from `FB_PUBLIC_LOAD_DATA_` in the form's public HTML and update all of them, and keep
 * every option label byte-for-byte identical to the form's choices (Google rejects others).
 * Every question on the form is optional, and it is a single page, so a plain POST to
 * `formResponse` records a response.
 */
export const INVITE_FORM_ID = '1FAIpQLSfyvoEvxmRfF9_S6Yd-8CYgXPKlVlFxq4dptlXorZU-lhxIGg'

export const INVITE_FORM_RESPONSE_URL = `https://docs.google.com/forms/d/e/${INVITE_FORM_ID}/formResponse`

export const INVITE_FORM_ENTRIES = {
  /** "Please provide your email address to receive launch updates and early access invitations" */
  email: 'entry.64160763',
  /** "What is your primary reason for being interested…" (multiple choice) */
  reason: 'entry.416712925',
  /** "What type of motorbike do you primarily ride?" (dropdown) */
  bike: 'entry.962853232',
  /** "Do you have any suggestions or specific features you would like to see in the app?" */
  notes: 'entry.1952058480',
} as const

/** Choices for the reason question, exactly as on the form. */
export const REASON_OPTIONS = [
  'Connecting with local riders and making new friends',
  'Finding and joining local riding clubs or groups',
  'Planning and organizing group rides and events',
  'Sharing photos, videos, and stories from my rides',
  'Getting recommendations for routes, gear, and maintenance',
  'Buying/Selling gear or bikes within the community',
] as const

/** Choices for the bike question, exactly as on the form. */
export const BIKE_OPTIONS = [
  'Sport Bike/Supersport',
  'Cruiser/Bagger',
  'Standard/Naked Bike',
  'Dual Sport/Adventure (ADV)',
  'Dirt Bike/Off-Road',
  'Touring Bike',
  'Scooter/Moped',
  'Electric Motorcycle',
  "Currently don't own a bike, but plan to soon",
] as const

/**
 * Who is asking. The form has no such question, so this is written as the first line of the
 * suggestions answer ("Requesting as: …"), where whoever reads the sheet sees it.
 */
export const ROLE_OPTIONS = [
  { value: 'rider', label: 'A rider' },
  { value: 'club', label: 'I run a club or riding group' },
  { value: 'brand', label: 'I run a brand, shop or service' },
] as const

export type InviteRole = (typeof ROLE_OPTIONS)[number]['value']

const optionalChoice = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess((v) => (v === '' || v === null ? undefined : v), z.enum(values).optional())

export const inviteRequestSchema = z.object({
  email: z
    .string({ error: 'Enter your email address.' })
    .trim()
    .min(1, 'Enter your email address.')
    .max(254, 'That email address is too long.')
    .email('Enter a valid email address, like name@example.com.'),
  role: z.enum(['rider', 'club', 'brand'], { error: 'Tell us who you are.' }),
  reason: optionalChoice(REASON_OPTIONS),
  bike: optionalChoice(BIKE_OPTIONS),
  notes: z
    .string()
    .trim()
    .max(1000, 'Keep it under 1,000 characters.')
    .optional()
    .transform((v) => v || undefined),
})

export type InviteRequest = z.infer<typeof inviteRequestSchema>

/** URL-encoded body for the Google Form `formResponse` endpoint. */
export function buildInviteFormBody(input: InviteRequest): URLSearchParams {
  const body = new URLSearchParams()
  body.set(INVITE_FORM_ENTRIES.email, input.email)
  if (input.reason) body.set(INVITE_FORM_ENTRIES.reason, input.reason)
  if (input.bike) body.set(INVITE_FORM_ENTRIES.bike, input.bike)
  const roleLabel = ROLE_OPTIONS.find((r) => r.value === input.role)?.label ?? input.role
  const notes = [`Requesting as: ${roleLabel} (via revvie web)`, input.notes]
    .filter(Boolean)
    .join('\n\n')
  body.set(INVITE_FORM_ENTRIES.notes, notes)
  return body
}

export type InviteRequestState =
  | { status: 'idle' }
  | { status: 'success'; email: string }
  | {
      status: 'error'
      message: string
      fieldErrors?: Partial<
        Record<'email' | 'role' | 'reason' | 'bike' | 'notes', string>
      >
      /** Echo of what was typed, so a failed submit does not wipe the form. */
      values?: Partial<Record<'email' | 'role' | 'reason' | 'bike' | 'notes', string>>
    }
