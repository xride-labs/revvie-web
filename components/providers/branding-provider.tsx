'use client'

import React from 'react'
import { useAppSelector } from '@/core/store/hooks'
import { useGetPublicBrandingQuery } from '@/features/platform/api'
import { selectBranding, selectBrandColors } from '@/store/slices/brandingSlice'

/**
 * Loads the public branding record into Redux (site name, tagline, support email, logo
 * assets). It deliberately does NOT write colours or fonts onto the document any more
 * (G-A14): the design system in app/globals.css is the only source of colour and type, and
 * colour schemes are chosen per user in the console (lib/theme).
 */
export function BrandingProvider({ children }: { children: React.ReactNode }) {
  // Fulfilled action updates brandingSlice (sanitised) through its matchers.
  useGetPublicBrandingQuery()
  return <>{children}</>
}

/** Active branding from Redux. Same shape as before the redesign. */
export function useBranding() {
  const branding = useAppSelector(selectBranding)
  const colors = useAppSelector(selectBrandColors)

  return {
    branding,
    logoUrl: branding.logoUrl,
    iconUrl: branding.iconUrl,
    faviconUrl: branding.faviconUrl,
    siteName: branding.siteName,
    tagline: branding.tagline,
    supportEmail: branding.supportEmail,
    fontFamily: branding.fontFamily,
    emailHeaderBadge: branding.emailHeaderBadge,
    colors,
  }
}
