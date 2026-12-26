import { describe, expect, it } from 'vitest'

import type { BrandingConfig } from '@/entities/admin/model'
import { DEFAULT_BRANDING, DESIGN_SYSTEM_BRAND_COLORS } from '@/store/slices/brandingSlice'

import {
  EMAIL_SCHEMES,
  SCHEME_EMAIL_COLORS,
  brandingChanges,
  contrastRatio,
  matchEmailScheme,
  validateBranding,
} from './email-look'

const base: BrandingConfig = { ...DEFAULT_BRANDING, updatedAt: null }

describe('contrastRatio', () => {
  it('matches known WCAG values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0)
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5)
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(21, 0)
  })
})

describe('email schemes', () => {
  it('offers only dark schemes whose accent keeps white button text readable', () => {
    expect(EMAIL_SCHEMES.map((s) => s.id)).toEqual(['default', 'midnight_blue', 'electric_purple'])
  })

  it('keeps the default scheme equal to the design-system colours', () => {
    expect(SCHEME_EMAIL_COLORS.default).toEqual(DESIGN_SYSTEM_BRAND_COLORS)
  })

  it('recognises a record that holds a scheme, case-insensitively', () => {
    expect(matchEmailScheme(base)).toBe('default')
    const lower = Object.fromEntries(
      Object.entries(SCHEME_EMAIL_COLORS.midnight_blue).map(([k, v]) => [k, v.toLowerCase()]),
    )
    expect(matchEmailScheme(lower)).toBe('midnight_blue')
    expect(matchEmailScheme({ ...base, primaryColor: '#123456' })).toBeNull()
    // Not offered for email, so never "matched" either.
    expect(matchEmailScheme(SCHEME_EMAIL_COLORS.forest_green)).toBeNull()
  })
})

describe('brandingChanges', () => {
  it('sends only the fields that changed', () => {
    expect(brandingChanges(base, { ...base })).toEqual({})
    expect(
      brandingChanges(base, { ...base, siteName: 'Revvie Beta', ...SCHEME_EMAIL_COLORS.electric_purple }),
    ).toEqual({ siteName: 'Revvie Beta', ...SCHEME_EMAIL_COLORS.electric_purple })
  })

  it('sends a removed favicon as null', () => {
    const withFavicon = { ...base, faviconUrl: 'https://cdn.example/f.png' }
    expect(brandingChanges(withFavicon, { ...withFavicon, faviconUrl: null })).toEqual({
      faviconUrl: null,
    })
  })
})

describe('validateBranding', () => {
  it('passes the defaults', () => {
    expect(validateBranding(base)).toEqual({})
  })

  it('flags what the backend would reject', () => {
    const errors = validateBranding({
      ...base,
      siteName: '',
      siteUrl: 'revvie.app',
      supportEmail: 'nope',
      tagline: 'x'.repeat(101),
      emailHeaderBadge: 'x'.repeat(31),
      logoUrl: '',
    })
    expect(Object.keys(errors).sort()).toEqual(
      ['emailHeaderBadge', 'logoUrl', 'siteName', 'siteUrl', 'supportEmail', 'tagline'].sort(),
    )
  })
})
