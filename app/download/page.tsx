import type { Metadata } from 'next'
import Link from 'next/link'
import { DownloadSimpleIcon } from '@phosphor-icons/react/ssr'

import { KeyValueList, type KeyValueItem } from '@/components/patterns/key-value'
import { SceneArt } from '@/components/patterns/scene-art'
import { Button } from '@/components/ui/button'
import { CONTACT_MAILTO, DOWNLOAD_HREF, INVITE_REQUEST_HREF, SITE } from '@/config/site'
import {
  formatApkBuiltAt,
  formatApkSize,
  formatApkVersion,
  type ApkManifest,
} from '@/lib/apk-manifest'
import { getApkManifest } from '@/lib/apk-manifest.server'
import { DeviceHint } from './_components/device-hint'

const DESCRIPTION =
  'Download the Revvie Android app (closed beta). Version, size, checksum and how to install the APK on your phone.'

export const metadata: Metadata = {
  title: 'Download for Android',
  description: DESCRIPTION,
  alternates: { canonical: DOWNLOAD_HREF },
  openGraph: {
    title: 'Download Revvie for Android',
    description: DESCRIPTION,
    type: 'website',
    url: DOWNLOAD_HREF,
  },
}

/** The manifest changes on every mobile build (contract 06: max-age 60). */
export const revalidate = 60

const LINK = 'text-brand-primary-text underline-offset-4 hover:underline'

function formatBuildDate(builtAt?: string): string | null {
  if (!builtAt) return null
  const t = Date.parse(builtAt)
  if (Number.isNaN(t)) return null
  return new Date(t).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
}

function facts(manifest: ApkManifest): KeyValueItem[] {
  const date = formatBuildDate(manifest.builtAt)
  const relative = formatApkBuiltAt(manifest.builtAt)
  return [
    {
      label: 'Version',
      value: formatApkVersion(manifest.versionName).replace(/^Version /, ''),
    },
    { label: 'Size', value: formatApkSize(manifest.sizeBytes) },
    {
      label: 'Released',
      value: date ? (
        <time dateTime={manifest.builtAt}>
          {date}
          {relative && (
            <span className="text-text-secondary">
              {' '}
              · {relative.replace(/^Updated /, '')}
            </span>
          )}
        </time>
      ) : null,
    },
    { label: 'Works on', value: 'Android phones (64-bit, arm64)' },
  ]
}

export default async function DownloadPage() {
  const manifest = await getApkManifest()
  const pageUrl = new URL(DOWNLOAD_HREF, SITE.url).toString()

  return (
    <div className="mx-auto w-full max-w-[80rem] px-4 py-12 lg:px-6 lg:py-16">
      <section
        aria-labelledby="download-title"
        className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16"
      >
        <div className="flex max-w-[40rem] flex-col gap-6">
          <div>
            <p className="type-eyebrow">Android · closed beta</p>
            <h1 id="download-title" className="mt-2 type-hero text-text-primary">
              Revvie for Android
            </h1>
            <p className="mt-4 type-lead text-text-secondary">
              We are inviting riders in small batches during the closed beta.
              {/* Without a build, the panel below already carries the invite button. */}
              {manifest && (
                <>
                  {' '}
                  Not invited yet?{' '}
                  <Link href={INVITE_REQUEST_HREF} className={LINK}>
                    Request an invite
                  </Link>
                  .
                </>
              )}
            </p>
          </div>

          {manifest ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <Button asChild size="xl">
                  <a href={manifest.url} rel="noopener">
                    <DownloadSimpleIcon aria-hidden weight="bold" className="size-5" />
                    Download the APK
                  </a>
                </Button>
                <span className="type-body-dense text-text-secondary tabular-nums">
                  {[
                    formatApkVersion(manifest.versionName),
                    formatApkSize(manifest.sizeBytes),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              <DeviceHint pageUrl={pageUrl} />
            </div>
          ) : (
            <div
              role="status"
              className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5"
            >
              <p className="type-title text-text-primary">
                The download isn&apos;t available right now
              </p>
              <p className="type-body-dense text-text-secondary">
                We couldn&apos;t load the latest build. Please check back in a few
                minutes. You can still request an invite, or write to us at{' '}
                {SITE.contactEmail}.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild>
                  <Link href={INVITE_REQUEST_HREF}>Request an invite</Link>
                </Button>
                <Button asChild variant="secondary">
                  <a href={CONTACT_MAILTO}>Email us</a>
                </Button>
              </div>
            </div>
          )}
        </div>

        <SceneArt
          name="motorcycle"
          size={220}
          motion="pop"
          priority
          className="hidden justify-self-center lg:inline-flex"
        />
      </section>

      {manifest && (
        <div className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-2 lg:gap-16">
          <section aria-labelledby="build-title">
            <h2 id="build-title" className="type-section text-text-primary">
              This build
            </h2>
            <KeyValueList items={facts(manifest)} columns={2} className="mt-3" />
            {manifest.sha256 && (
              <div className="mt-6">
                <KeyValueList
                  items={[
                    {
                      label: 'SHA-256 checksum',
                      value: <span className="break-all">{manifest.sha256}</span>,
                      copyable: manifest.sha256,
                      mono: true,
                    },
                  ]}
                />
                <p className="mt-3 type-caption text-text-muted">
                  Optional: to check the file wasn&apos;t changed on the way, compare this
                  with the checksum of your download. On a computer, run{' '}
                  <code className="font-mono text-text-secondary">
                    certutil -hashfile FILE SHA256
                  </code>{' '}
                  (Windows),{' '}
                  <code className="font-mono text-text-secondary">
                    shasum -a 256 FILE
                  </code>{' '}
                  (macOS) or{' '}
                  <code className="font-mono text-text-secondary">sha256sum FILE</code>{' '}
                  (Linux).
                </p>
              </div>
            )}
          </section>

          <section aria-labelledby="install-title">
            <h2 id="install-title" className="type-section text-text-primary">
              How to install
            </h2>
            <ol className="mt-3 flex flex-col divide-y divide-hairline border-y border-hairline">
              {INSTALL_STEPS.map((step, i) => (
                <li key={i} className="grid grid-cols-[2rem_1fr] gap-3 py-4">
                  <span aria-hidden className="type-metric text-brand-primary-text">
                    {i + 1}
                  </span>
                  <div>
                    <p className="type-title-sm text-text-primary">{step.title}</p>
                    <p className="mt-1 type-body-dense text-text-secondary">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <h3 className="mt-8 type-title text-text-primary">Good to know</h3>
            <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 type-body-dense text-text-secondary marker:text-text-muted">
              <li>
                Installed a Revvie build before 25 Dec 2026? Uninstall it once first: the
                app is now signed with a new key. Later builds install over the top.
              </li>
              <li>
                The app doesn&apos;t update itself yet. Come back to this page for new
                builds; the version above is always the latest.
              </li>
              <li>An iPhone version is not available yet.</li>
            </ul>
          </section>
        </div>
      )}
    </div>
  )
}

const INSTALL_STEPS = [
  {
    title: 'Download on your phone',
    body: 'Open this page on your Android phone and tap “Download the APK”. Your browser may ask you to confirm the download.',
  },
  {
    title: 'Open the file',
    body: 'Tap the finished download in the notification, or find the Revvie file in your Downloads folder.',
  },
  {
    title: 'Allow the install',
    body: 'The first time, Android asks to allow “Install unknown apps” for your browser. Turn it on, go back, then tap Install.',
  },
  {
    title: 'Sign in',
    body: 'Open Revvie and sign in with your email, using a one-time code, or with Google.',
  },
] as const
