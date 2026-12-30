/**
 * Facts the whole site repeats. Change them here, not in page copy.
 * Launch status (owner decision 5, 2026-12-25): closed beta, invite only; Android APK only;
 * no App Store / Play Store listing yet.
 */
export const SITE = {
  name: 'Revvie',
  company: 'XRide Labs',
  url: process.env.NEXT_PUBLIC_APP_URL || 'https://revvie.xride-labs.in',
  contactEmail: 'hello@xride-labs.in',
  /**
   * Who answers complaints, as the policy pages name them. XRide Labs is not a registered
   * company yet, so there is no CIN or GSTIN to show. No phone number until there is one that
   * somebody answers, and no door number until there is a real one: a made-up value of either
   * belongs to a stranger.
   */
  grievanceOfficer: 'Krithik M',
  address: 'Near Christ University, Koramangala, Bengaluru, Karnataka, India',
  tagline: 'Ride. Track. Connect.',
  /** One-line status used in metadata and footers. */
  launchStatus: 'Closed beta, invite only. Android app available as a direct download.',
} as const

/**
 * "Request an invite" goes to the existing launch-interest form (/launch/interest, a Google Form
 * embed owned by the auth/launch track). If that route is ever removed, point this at
 * INVITE_MAILTO instead; never at a form that does not submit anywhere.
 */
export const INVITE_REQUEST_HREF = '/launch/interest'
export const INVITE_MAILTO = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent('Revvie beta invite request')}`
export const CONTACT_MAILTO = `mailto:${SITE.contactEmail}`

/** Public download page (reads the APK manifest). */
export const DOWNLOAD_HREF = '/download'
