import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { BrandingConfig } from '@/entities/admin/model'
import { platformApiSlice } from '@/features/platform/api'
import { adminOpsApi } from '@/features/admin/api/ops'
import { SCHEME_IDS, type SchemeId } from '@/lib/theme/schemes'

/**
 * Platform branding (site name, tagline, support email, logo assets, email badge).
 *
 * Since the redesign (G-A14) branding can NOT restyle the product: colours and fonts come
 * from the design system (app/globals.css). The colour fields are kept on BrandingConfig
 * because the backend stores them and transactional emails read them, but the web never
 * writes them onto CSS variables. Fonts are limited to the two approved families.
 */

/** The only families the product loads (01 §2.1). Everything else is rejected. */
export const APPROVED_BRAND_FONTS = [
  'Chakra Petch',
  'Atkinson Hyperlegible Next',
] as const
export type ApprovedBrandFont = (typeof APPROVED_BRAND_FONTS)[number]

/** Colour schemes an admin may reference (same set users can pick in the console). */
export const APPROVED_BRAND_SCHEMES: readonly SchemeId[] = SCHEME_IDS

/** Design-system values mirrored into the legacy colour fields (dark Cockpit scheme). */
export const DESIGN_SYSTEM_BRAND_COLORS = {
  primaryColor: '#FF1D2D',
  deepColor: '#C81422',
  canvasColor: '#0D0D0F',
  surfaceColor: '#161619',
  borderColor: '#2C2C32',
} as const

export function isApprovedBrandFont(font: unknown): font is ApprovedBrandFont {
  return (
    typeof font === 'string' && (APPROVED_BRAND_FONTS as readonly string[]).includes(font)
  )
}

/** Drops anything that would break the system (unapproved fonts). Pure. */
export function sanitizeBranding(b: Partial<BrandingConfig>): Partial<BrandingConfig> {
  const out = { ...b }
  if ('fontFamily' in out && !isApprovedBrandFont(out.fontFamily)) {
    out.fontFamily = APPROVED_BRAND_FONTS[0]
  }
  return out
}

export const DEFAULT_BRANDING: BrandingConfig = {
  siteName: 'Revvie',
  siteUrl: 'https://revvie.xride-labs.in',
  supportEmail: 'hello@xride-labs.in',
  tagline: 'Ride. Track. Connect.',
  // Absolute: these also feed transactional emails.
  logoUrl: 'https://res.cloudinary.com/xride-labs/image/upload/revvie/icon_f6occl.png',
  iconUrl: 'https://res.cloudinary.com/xride-labs/image/upload/revvie/icon_f6occl.png',
  faviconUrl: null,
  ...DESIGN_SYSTEM_BRAND_COLORS,
  fontFamily: 'Chakra Petch',
  emailHeaderBadge: 'OFFICIAL DISPATCH',
}

export interface BrandingState {
  current: BrandingConfig
  isLoading: boolean
  error: string | null
}

const initialState: BrandingState = {
  current: DEFAULT_BRANDING,
  isLoading: false,
  error: null,
}

const merge = (
  state: BrandingState,
  payload: Partial<BrandingConfig> | null | undefined,
) => {
  if (!payload) return
  state.current = { ...state.current, ...sanitizeBranding(payload) }
  state.isLoading = false
}

export const brandingSlice = createSlice({
  name: 'branding',
  initialState,
  reducers: {
    setBrandingTokens: (state, action: PayloadAction<BrandingConfig>) => {
      state.current = { ...DEFAULT_BRANDING, ...sanitizeBranding(action.payload) }
    },
    resetBrandingTokens: (state) => {
      state.current = DEFAULT_BRANDING
    },
  },
  extraReducers: (builder) => {
    builder
      .addMatcher(
        platformApiSlice.endpoints.getPublicBranding.matchFulfilled,
        (state, { payload }) => merge(state, payload),
      )
      .addMatcher(
        adminOpsApi.endpoints.getBranding.matchFulfilled,
        (state, { payload }) => merge(state, payload),
      )
      .addMatcher(
        adminOpsApi.endpoints.updateBranding.matchFulfilled,
        (state, { payload }) => merge(state, payload),
      )
  },
})

export const { setBrandingTokens, resetBrandingTokens } = brandingSlice.actions

export const selectBranding = (state: { branding: BrandingState }) =>
  state.branding.current
/** Stored colour values (emails / admin preview only; the web UI never applies them). */
export const selectBrandColors = (state: { branding: BrandingState }) => ({
  primary: state.branding.current.primaryColor,
  deep: state.branding.current.deepColor,
  canvas: state.branding.current.canvasColor,
  surface: state.branding.current.surfaceColor,
  border: state.branding.current.borderColor,
})
export const selectBrandLogo = (state: { branding: BrandingState }) =>
  state.branding.current.logoUrl
export const selectBrandSiteName = (state: { branding: BrandingState }) =>
  state.branding.current.siteName

export default brandingSlice.reducer
