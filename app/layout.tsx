import type { Metadata, Viewport } from 'next'
import '@fontsource/chakra-petch/600.css'
import '@fontsource/chakra-petch/700.css'
import '@fontsource/atkinson-hyperlegible-next/400.css'
import '@fontsource/atkinson-hyperlegible-next/500.css'

import { Providers } from '@/components/providers'
import { PinwrenWidget } from '@/components/feedback/pinwren-widget'
import { SITE } from '@/config/site'
import { schemeBootScript } from '@/lib/theme/schemes'
import './globals.css'

const DESCRIPTION =
  'Revvie is the social platform for motorcycle riders: clubs, group rides, live ride tracking, events, expense splitting and a rider marketplace. Closed beta, invite only, with the Android app available as a direct download. This site is the console for club managers and brand owners.'

export const metadata: Metadata = {
  // Required for relative OG/icon URLs to resolve to an absolute address instead of
  // silently pointing at localhost in production.
  metadataBase: new URL(SITE.url),
  title: {
    default: 'Revvie: ride, track, connect',
    template: '%s · Revvie',
  },
  description: DESCRIPTION,
  keywords: [
    'motorcycle',
    'riders',
    'motorcycle clubs',
    'group rides',
    'ride tracking',
    'events',
    'expense splitting',
    'marketplace',
  ],
  authors: [{ name: SITE.company }],
  icons: {
    // /favicon.ico is served automatically from app/favicon.ico by Next's file
    // convention — only the icons without a convention-matching filename go here.
    apple: '/favicon/apple-touch-icon.png',
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    title: 'Revvie: ride, track, connect',
    description: DESCRIPTION,
    type: 'website',
    siteName: 'Revvie',
  },
}

export const viewport: Viewport = {
  themeColor: '#0d0d0f',
  colorScheme: 'dark light',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // data-scheme/data-mode default to the dark Cockpit scheme. The boot script switches them
    // before paint on console routes where the user picked another scheme (lib/theme).
    // data-scroll-behavior: lets Next jump (not glide) to the top on a route change while
    // in-page anchors keep the smooth scrolling set in globals.css.
    <html
      lang="en"
      data-scheme="default"
      data-mode="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: schemeBootScript() }} />
      </head>
      <body className="min-h-dvh bg-canvas font-sans text-text-primary antialiased">
        <Providers>
          {children}
          <PinwrenWidget />
        </Providers>
      </body>
    </html>
  )
}
