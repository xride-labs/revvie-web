import type { Metadata } from 'next'
import Link from 'next/link'

import { PhotoBackdrop } from '@/components/patterns/photo'
import { Button } from '@/components/ui/button'
import { DOWNLOAD_HREF, INVITE_REQUEST_HREF } from '@/config/site'
import { formatApkVersion } from '@/lib/apk-manifest'
import { getApkManifest } from '@/lib/apk-manifest.server'
import { BetaSteps } from './_components/beta-steps'

export const metadata: Metadata = {
  title: 'Closed beta',
  description:
    'Revvie is in closed beta, invite only. The Android app is a direct download; club managers and brand owners also get the web console.',
  alternates: { canonical: '/launch' },
}

export const revalidate = 60

const AUDIENCES = [
  {
    who: 'Riders',
    what: 'Use the Android app: group rides with live tracking, clubs, events, your garage and the rider marketplace.',
  },
  {
    who: 'Club managers',
    what: 'Use the app on the road and this website’s club console for members, roles, rides, events and expenses.',
  },
  {
    who: 'Brands and shops',
    what: 'Use the brand portal on this website for products, services, campaigns and discounts.',
  },
] as const

export default async function LaunchPage() {
  const manifest = await getApkManifest()

  return (
    <>
      <PhotoBackdrop
        name="welcome-explore"
        scrim="full"
        priority
        sizes="100vw"
        objectPosition="center 60%"
        className="min-h-[28rem] md:min-h-[32rem]"
      >
        <div className="mx-auto flex min-h-[28rem] w-full max-w-[80rem] flex-col justify-end px-4 pt-16 pb-12 md:min-h-[32rem] lg:px-6">
          <p className="type-label text-ink-on-photo-muted">Closed beta · invite only</p>
          <h1 className="mt-3 max-w-[18ch] type-hero text-ink-on-photo">
            We’re riding with a small group first.
          </h1>
          <p className="mt-4 max-w-[58ch] type-lead text-ink-on-photo-muted">
            We are testing with invited riders, clubs and brands before opening wider. The
            Android app is a direct download; an iPhone version is not available yet.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href={INVITE_REQUEST_HREF}>Request an invite</Link>
            </Button>
            {manifest && (
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-photo-glass-border text-ink-on-photo hover:bg-photo-scrim-soft focus-visible:outline-ink-on-photo"
              >
                <Link href={DOWNLOAD_HREF}>Get the Android app</Link>
              </Button>
            )}
          </div>
          {manifest && (
            <p className="mt-3 type-caption text-ink-on-photo-muted tabular-nums">
              Latest build: {formatApkVersion(manifest.versionName)}
            </p>
          )}
        </div>
      </PhotoBackdrop>

      <div className="mx-auto grid w-full max-w-[80rem] gap-12 px-4 py-14 lg:grid-cols-2 lg:gap-16 lg:px-6 lg:py-20">
        <section aria-labelledby="how-title">
          <h2 id="how-title" className="type-hero-section text-text-primary">
            How the beta works
          </h2>
          <BetaSteps className="mt-6" />
        </section>

        <section aria-labelledby="who-title">
          <h2 id="who-title" className="type-hero-section text-text-primary">
            Where you use Revvie
          </h2>
          <dl className="mt-6 flex flex-col divide-y divide-hairline border-y border-hairline">
            {AUDIENCES.map((a) => (
              <div
                key={a.who}
                className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr] sm:gap-4"
              >
                <dt className="type-title text-text-primary">{a.who}</dt>
                <dd className="type-body-dense text-text-secondary">{a.what}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 type-body-dense text-text-secondary">
            Already invited and running a club or brand?{' '}
            <Link
              href="/login"
              className="text-brand-primary-text underline-offset-4 hover:underline"
            >
              Sign in to the console
            </Link>
            .
          </p>
        </section>
      </div>
    </>
  )
}
