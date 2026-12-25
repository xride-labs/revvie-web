import Link from 'next/link'

import { ApkDownloadView } from '@/components/patterns/apk-download-view'
import { Button } from '@/components/ui/button'
import { DOWNLOAD_HREF, INVITE_REQUEST_HREF, SITE } from '@/config/site'
import type { ApkManifest } from '@/lib/apk-manifest'

const TALK_TO_US_MAILTO = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent('Talking to Revvie')}`

/**
 * Closing band: how the closed beta actually works (three real steps), the manifest-driven
 * Android download, and an honest "Talk to us" for partners, press and investors (a plain
 * email: there is no investor form, and no funding claims).
 */
export function BetaSection({ manifest }: { manifest: ApkManifest | null }) {
  const steps = [
    {
      title: 'Request an invite',
      body: (
        <>
          Fill in the{' '}
          <Link
            href={INVITE_REQUEST_HREF}
            className="text-brand-primary-text underline underline-offset-4"
          >
            short invite form
          </Link>{' '}
          so we know who you are and where you ride.
        </>
      ),
    },
    {
      title: 'Install the Android app',
      body: manifest ? (
        <>
          Download the APK from this site. The first time, your phone asks you to allow
          installs from your browser.{' '}
          <Link
            href={DOWNLOAD_HREF}
            className="text-brand-primary-text underline underline-offset-4"
          >
            Install help
          </Link>
        </>
      ) : (
        <>
          The Android APK is downloaded from this site. If the button is missing, the
          download is briefly unavailable; the{' '}
          <Link
            href={DOWNLOAD_HREF}
            className="text-brand-primary-text underline underline-offset-4"
          >
            download page
          </Link>{' '}
          has the latest status.
        </>
      ),
    },
    {
      title: 'Sign in with your invited email',
      body: 'There are no passwords: sign in with a one-time code sent to that email, or with Google.',
    },
  ]

  return (
    <section id="download" aria-labelledby="beta-title" className="landing-section-lg">
      <div className="landing-container grid gap-14 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:gap-16">
        <div className="flex flex-col gap-6">
          <p className="type-eyebrow">Closed beta</p>
          <h2
            id="beta-title"
            className="type-hero-section text-balance text-text-primary"
          >
            Get on the beta.
          </h2>
          <p className="max-w-[46ch] type-lead text-text-secondary">
            Revvie is invite only during the beta. The app installs for anyone, but
            signing in needs an invited account. There is no iPhone version yet.
          </p>
          <ApkDownloadView manifest={manifest} />
        </div>

        <ol className="flex flex-col border-t border-border">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 border-b border-hairline py-6"
            >
              <span aria-hidden className="type-metric text-text-muted">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="flex flex-col gap-1.5">
                <h3 className="type-title text-text-primary">{step.title}</h3>
                <p className="type-body text-text-secondary">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="landing-container mt-20">
        <div className="flex flex-col gap-5 border-t border-border pt-8 md:flex-row md:items-center md:justify-between">
          <div className="flex max-w-[52ch] flex-col gap-1.5">
            <h2 className="type-headline text-text-primary">
              Partners, press and investors
            </h2>
            <p className="type-body text-text-secondary">
              Building something for riders, or want to talk about Revvie? Write to us at{' '}
              {SITE.contactEmail}.
            </p>
          </div>
          <Button asChild variant="outline" size="lg" className="shrink-0">
            <a href={TALK_TO_US_MAILTO}>Talk to us</a>
          </Button>
        </div>
      </div>
    </section>
  )
}
