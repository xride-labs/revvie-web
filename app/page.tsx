import type { Metadata } from 'next'

import {
  AppSection,
  BetaSection,
  ConsoleSection,
  HeroSection,
  NowSection,
} from '@/components/landing'
import { PublicFooter } from '@/components/public/public-footer'
import { PublicHeader } from '@/components/public/public-header'
import { SITE } from '@/config/site'
import { getLandingEvents, getLandingListings } from '@/features/landing/server'
import { getApkManifest } from '@/lib/apk-manifest.server'

const TITLE = 'Revvie: the app for motorcycle clubs and group rides'
const DESCRIPTION =
  'Plan group rides, see the whole pack live on one map, run club events and split the costs. Revvie is in closed beta on Android, invite only. Club managers and brands use the web console.'

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    url: '/',
    title: TITLE,
    description: DESCRIPTION,
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
}

/**
 * Marketing home. Server-rendered: the APK manifest (60s) and the public events / listings
 * teasers (300s) are read on the server, so the page is static between revalidations and
 * nothing on it depends on client JavaScript except the shared header.
 */
export default async function Home() {
  const [manifest, events, listings] = await Promise.all([
    getApkManifest(),
    getLandingEvents(3),
    getLandingListings(4),
  ])

  return (
    <div className="landing-shell flex min-h-dvh flex-col bg-canvas">
      <PublicHeader />
      <main id="main" className="flex-1">
        <HeroSection manifest={manifest} />
        <AppSection />
        <ConsoleSection />
        <NowSection events={events} listings={listings} />
        <BetaSection manifest={manifest} />
      </main>
      <PublicFooter />
      <script
        type="application/ld+json"
        // Organisation + app facts only; no ratings, counts or prices (there are none to state).
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Organization',
                name: SITE.company,
                url: SITE.url,
                email: SITE.contactEmail,
                logo: `${SITE.url}/logo-mark.png`,
                brand: { '@type': 'Brand', name: SITE.name },
              },
              {
                '@type': 'MobileApplication',
                name: SITE.name,
                operatingSystem: 'Android',
                applicationCategory: 'SocialNetworkingApplication',
                description: DESCRIPTION,
                url: SITE.url,
                publisher: { '@type': 'Organization', name: SITE.company },
              },
            ],
          }),
        }}
      />
    </div>
  )
}
