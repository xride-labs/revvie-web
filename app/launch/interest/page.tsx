import type { Metadata } from 'next'
import Link from 'next/link'

import { getApkManifest } from '@/lib/apk-manifest.server'
import { BetaSteps } from '../_components/beta-steps'
import { InviteRequestForm } from './_components/invite-request-form'

export const metadata: Metadata = {
  title: 'Request an invite',
  description:
    'Revvie is in closed beta and invite only. Request an invite for the Android app and, if you run a club or a brand, the web console.',
  alternates: { canonical: '/launch/interest' },
}

export const revalidate = 60

export default async function LaunchInterestPage() {
  const manifest = await getApkManifest()

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 md:px-6 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-16 lg:px-8 lg:py-16">
      <div className="flex flex-col gap-6">
        <div>
          <p className="type-eyebrow">Closed beta</p>
          <h1 className="mt-2 type-hero-section text-text-primary">Request an invite</h1>
          <p className="mt-4 max-w-[58ch] type-lead text-text-secondary">
            Revvie is invite only while we test it with a small group of riders, clubs and
            brands. Tell us a little about you and we&apos;ll email your invite.
          </p>
        </div>

        <BetaSteps className="max-w-[58ch]" />

        <p className="max-w-[58ch] type-body-dense text-text-secondary">
          Already invited?{' '}
          {manifest ? (
            <Link
              href="/download"
              className="text-brand-primary-text underline-offset-4 hover:underline"
            >
              Get the Android app
            </Link>
          ) : (
            'Open the Revvie app'
          )}{' '}
          and sign in with that email. Club managers and brand owners can also{' '}
          <Link
            href="/login"
            className="text-brand-primary-text underline-offset-4 hover:underline"
          >
            sign in to the web console
          </Link>
          .
        </p>
      </div>

      <section
        aria-labelledby="invite-form-title"
        className="h-fit rounded-lg border border-border bg-surface p-5 sm:p-6"
      >
        <h2 id="invite-form-title" className="sr-only">
          Invite request form
        </h2>
        <InviteRequestForm manifest={manifest} />
      </section>
    </div>
  )
}
