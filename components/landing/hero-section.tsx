import Link from 'next/link'
import { ArrowRightIcon } from '@phosphor-icons/react/dist/ssr'

import { ApkDownloadView } from '@/components/patterns/apk-download-view'
import { PhotoBackdrop } from '@/components/patterns/photo'
import { formatApkBuiltAt, formatApkVersion, type ApkManifest } from '@/lib/apk-manifest'

/**
 * Home hero: one licensed photo (public/photos, welcome-ride, Unsplash License) under a scrim,
 * a sentence-case headline, the real Android download (manifest-driven) and a strip of plain
 * facts along the bottom. The strip holds statements, not metrics: Revvie has no public
 * aggregates endpoint, so there are no rider / ride / club counts anywhere on this page.
 */
export function HeroSection({ manifest }: { manifest: ApkManifest | null }) {
  const facts = [
    { label: 'Status', value: 'Closed beta, invite only' },
    { label: 'Rider app', value: 'Android. iPhone is not available yet' },
    manifest
      ? {
          label: 'Latest build',
          value: [
            formatApkVersion(manifest.versionName),
            formatApkBuiltAt(manifest.builtAt),
          ]
            .filter(Boolean)
            .join(' · '),
        }
      : null,
    { label: 'On the web', value: 'A console for clubs and brands' },
  ].filter((f): f is { label: string; value: string } => f !== null)

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[min(46rem,calc(100svh-4rem))] flex-col overflow-hidden bg-canvas"
    >
      {/* Below lg the photo fills the hero under a flat full scrim (the copy spans the width).
          From lg it sits in the right 62% and fades into the canvas, so the copy never sits on
          the rider. Scrims use the photo-scrim / canvas tokens only. */}
      <PhotoBackdrop
        name="welcome-ride"
        scrim="none"
        priority
        sizes="(min-width: 1024px) 62vw, 100vw"
        objectPosition="40% 60%"
        className="absolute inset-0 -z-20 lg:left-auto lg:w-[62%]"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-photo-scrim lg:hidden" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 hidden lg:block"
        style={{
          background:
            'linear-gradient(to right, var(--rv-canvas) 0%, var(--rv-canvas) 38%, transparent 62%), linear-gradient(to bottom, transparent 55%, var(--rv-canvas) 100%)',
        }}
      />
      <div className="landing-container flex flex-1 flex-col justify-end gap-10 pt-24 pb-8 md:pt-32">
        <div className="flex max-w-[40rem] flex-col gap-6 animate-rv-enter lg:max-w-[34rem] xl:max-w-[38rem] motion-reduce:animate-none">
          <p className="type-label text-ink-on-photo-muted">
            Revvie · motorcycle clubs and group rides
          </p>
          <h1 id="hero-title" className="type-hero text-balance text-ink-on-photo">
            Ride out together.
            <span className="block text-ink-on-photo-muted">
              Leave the group chat behind.
            </span>
          </h1>
          <p className="max-w-[34rem] type-lead text-ink-on-photo-muted">
            Revvie is the app for motorcycle clubs and the riders in them. Plan the ride,
            see the whole pack live on one map, run the event and split the fuel
            afterwards.
          </p>
          <ApkDownloadView manifest={manifest} surface="photo" />
          <Link
            href="/login"
            className="group inline-flex min-h-11 w-fit items-center gap-2 font-display text-[15px] font-semibold text-ink-on-photo underline-offset-4 hover:underline"
          >
            Run a club or a brand? Sign in to the web console
            <ArrowRightIcon
              size={16}
              aria-hidden
              className="transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </Link>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-photo-glass-border pt-5 lg:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="flex min-w-0 flex-col gap-1">
              <dt className="type-label text-ink-on-photo-muted">{fact.label}</dt>
              <dd className="type-body-dense text-ink-on-photo tabular-nums">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
