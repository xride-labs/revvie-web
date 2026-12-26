/**
 * The look of Revvie's emails, limited to the design system (G-A14).
 *
 * Branding colours and the font only reach transactional emails (backend
 * `src/lib/emailTemplates.ts` → `resolveBrandTokens`); the web and mobile apps never read them.
 * The admin picks one of the app's colour schemes instead of typing hex values, and one of the
 * two approved fonts.
 *
 * Which schemes can an email use? The email template keeps light text on the scheme's canvas
 * and puts white text on the accent (buttons), so a scheme must be dark and its accent must
 * hold white text at 3:1 or better (WCAG, bold button labels). That rules out Daylight White
 * (light canvas), Forest Trail (2.3:1) and Canyon Amber (2.8:1). The rule is computed, not
 * hand-picked, so a scheme that changes value is re-checked by the tests.
 */
import type { BrandingConfig } from '@/entities/admin/model'
import { SCHEMES, type SchemeId } from '@/lib/theme/schemes'
import { APPROVED_BRAND_FONTS, DESIGN_SYSTEM_BRAND_COLORS } from '@/store/slices/brandingSlice'

export type EmailColorKey =
  | 'primaryColor'
  | 'deepColor'
  | 'canvasColor'
  | 'surfaceColor'
  | 'borderColor'

export type EmailColors = Record<EmailColorKey, string>

export const EMAIL_COLOR_KEYS: readonly EmailColorKey[] = [
  'primaryColor',
  'deepColor',
  'canvasColor',
  'surfaceColor',
  'borderColor',
]

/**
 * Per-scheme values from app/globals.css ([data-scheme] → --rv-brand-primary,
 * --rv-brand-primary-pressed, --rv-canvas, --rv-surface, --rv-border).
 */
export const SCHEME_EMAIL_COLORS: Record<SchemeId, EmailColors> = {
  default: { ...DESIGN_SYSTEM_BRAND_COLORS },
  arctic_white: {
    primaryColor: '#E01222',
    deepColor: '#B80D1B',
    canvasColor: '#F5F6F8',
    surfaceColor: '#FFFFFF',
    borderColor: '#D8DBE2',
  },
  midnight_blue: {
    primaryColor: '#3B82F6',
    deepColor: '#2B5DB1',
    canvasColor: '#0B0E14',
    surfaceColor: '#131722',
    borderColor: '#283246',
  },
  forest_green: {
    primaryColor: '#22C55E',
    deepColor: '#1CA24D',
    canvasColor: '#0B0F0C',
    surfaceColor: '#131A15',
    borderColor: '#27352B',
  },
  sunset_orange: {
    primaryColor: '#F97316',
    deepColor: '#CC5E12',
    canvasColor: '#0F0C0A',
    surfaceColor: '#181310',
    borderColor: '#332922',
  },
  electric_purple: {
    primaryColor: '#A855F7',
    deepColor: '#7F40BA',
    canvasColor: '#0D0B12',
    surfaceColor: '#15121D',
    borderColor: '#2D273D',
  },
}

function channel(c: number): number {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

/** WCAG relative luminance of a #RGB / #RRGGBB colour; NaN when it isn't one. */
export function relativeLuminance(hex: string): number {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return Number.NaN
  const h = m[1].length === 3 ? m[1].replace(/./g, (x) => x + x) : m[1]
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** WCAG contrast ratio between two colours (1–21). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

export const MIN_BUTTON_CONTRAST = 3

/** Schemes an email can use (see the module comment), in the app's picker order. */
export const EMAIL_SCHEMES = SCHEMES.filter(
  (s) =>
    s.mode === 'dark' &&
    contrastRatio(SCHEME_EMAIL_COLORS[s.id].primaryColor, '#FFFFFF') >= MIN_BUTTON_CONTRAST,
)

/** The scheme whose five colours the record holds, or null for anything else. */
export function matchEmailScheme(b: Partial<Pick<BrandingConfig, EmailColorKey>>): SchemeId | null {
  const found = EMAIL_SCHEMES.find((s) =>
    EMAIL_COLOR_KEYS.every(
      (k) => (b[k] ?? '').toLowerCase() === SCHEME_EMAIL_COLORS[s.id][k].toLowerCase(),
    ),
  )
  return found?.id ?? null
}

export const EMAIL_FONTS = APPROVED_BRAND_FONTS.map((value) => ({
  value,
  label: value,
  hint:
    value === 'Chakra Petch'
      ? 'The display face: headings, buttons and numbers.'
      : 'The reading face: long text, easiest to read.',
}))

/** Fields the PUT accepts, with the values that changed between two records. */
export const BRANDING_FIELDS = [
  'siteName',
  'siteUrl',
  'supportEmail',
  'tagline',
  'logoUrl',
  'iconUrl',
  'faviconUrl',
  'primaryColor',
  'deepColor',
  'canvasColor',
  'surfaceColor',
  'borderColor',
  'fontFamily',
  'emailHeaderBadge',
] as const satisfies readonly (keyof BrandingConfig)[]

export function brandingChanges(
  base: BrandingConfig,
  draft: BrandingConfig,
): Partial<BrandingConfig> {
  const out: Partial<BrandingConfig> = {}
  for (const k of BRANDING_FIELDS) {
    const a = base[k] ?? null
    const b = draft[k] ?? null
    if (a !== b) (out as Record<string, unknown>)[k] = draft[k] ?? null
  }
  return out
}

export type BrandingErrors = Partial<Record<(typeof BRANDING_FIELDS)[number], string>>

function isUrl(v: string): boolean {
  try {
    const u = new URL(v)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

/** Same limits as the backend's `updateBrandingSchema`, so the form fails before the API does. */
export function validateBranding(b: BrandingConfig): BrandingErrors {
  const e: BrandingErrors = {}
  const name = b.siteName.trim()
  if (!name) e.siteName = 'Enter a name.'
  else if (name.length > 50) e.siteName = 'Keep it to 50 characters.'
  if (!isUrl(b.siteUrl.trim())) e.siteUrl = 'Enter a full address, starting with https://.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.supportEmail.trim()))
    e.supportEmail = 'Enter an email address.'
  if (b.tagline.length > 100) e.tagline = 'Keep it to 100 characters.'
  const badge = b.emailHeaderBadge.trim()
  if (!badge) e.emailHeaderBadge = 'Enter a short label.'
  else if (badge.length > 30) e.emailHeaderBadge = 'Keep it to 30 characters.'
  if (!isUrl(b.logoUrl)) e.logoUrl = 'Upload a logo.'
  if (!isUrl(b.iconUrl)) e.iconUrl = 'Upload an icon.'
  if (b.faviconUrl && !isUrl(b.faviconUrl)) e.faviconUrl = 'Upload the favicon again.'
  return e
}
