'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowSquareOutIcon, DownloadSimpleIcon } from '@phosphor-icons/react'

import { ContentImage } from '@/components/patterns/content-image'
import { CopyButton } from '@/components/patterns/copy-button'
import { KeyValueList, type KeyValueItem } from '@/components/patterns/key-value'
import { Logo } from '@/components/patterns/logo'
import { Button } from '@/components/ui/button'
import { DOWNLOAD_HREF, INVITE_REQUEST_HREF } from '@/config/site'
import { formatApkSize, type ApkManifest } from '@/lib/apk-manifest'
import {
  androidIntentUrl,
  cameBackNotInstalled,
  detectDevice,
  notInstalledFallbackUrl,
  type Device,
  type ShareKind,
} from './deep-link'

export type { ShareKind } from './deep-link'

/** How long we wait for the app to take over before offering the manual buttons. */
const OPEN_TIMEOUT_MS = 1800

type Phase =
  | 'idle' // server render / before the device is known
  | 'opening' // Android: intent fired, waiting
  | 'not-opened' // Android: still here after the timeout (app missing or browser ignored it)
  | 'not-installed' // Android: Chrome came back through the fallback URL
  | 'ios'
  | 'desktop'

export interface ShareRedirectProps {
  kind: ShareKind
  id: string
  /** Small line above the title, e.g. "Ride shared on Revvie". */
  eyebrow: string
  title: string
  description?: string | null
  /** The entity's own cover/photo (user content). No image = no banner. */
  imageUrl?: string | null
  imageAlt?: string
  facts?: KeyValueItem[]
  /** APK manifest (server-fetched). null = download unavailable: offer the invite instead. */
  manifest: ApkManifest | null
}

/**
 * Landing page for a link shared from the app (/r /m /c /i /u /l). On Android it opens the
 * Revvie app straight away through an intent URL; if the app is not installed Chrome comes
 * back here (fallback URL) and we offer the APK. iPhone and desktop visitors get the preview
 * plus what they can actually do (no fake store badges: Android only, closed beta).
 */
export function ShareRedirect({
  kind,
  id,
  eyebrow,
  title,
  description,
  imageUrl,
  imageAlt = '',
  facts,
  manifest,
}: ShareRedirectProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [intentUrl, setIntentUrl] = useState<string | null>(null)
  const [pageUrl, setPageUrl] = useState<string>('')

  useEffect(() => {
    const device: Device = detectDevice(navigator.userAgent, navigator.maxTouchPoints)
    const href = window.location.href
    const cleanUrl = (() => {
      const u = new URL(href)
      u.search = ''
      u.hash = ''
      return u.toString()
    })()
    const intent = androidIntentUrl(kind, id, notInstalledFallbackUrl(href))
    /* eslint-disable react-hooks/set-state-in-effect -- browser-only facts, read once */
    setPageUrl(cleanUrl)
    setIntentUrl(intent)

    if (device !== 'android') {
      setPhase(device)
      return
    }
    if (cameBackNotInstalled(window.location.search)) {
      setPhase('not-installed')
      return
    }
    setPhase('opening')
    /* eslint-enable react-hooks/set-state-in-effect */

    const fire = window.setTimeout(() => {
      window.location.href = intent
    }, 300)
    const giveUp = window.setTimeout(() => {
      if (!document.hidden) setPhase('not-opened')
    }, OPEN_TIMEOUT_MS)
    return () => {
      window.clearTimeout(fire)
      window.clearTimeout(giveUp)
    }
  }, [kind, id])

  const download = manifest ? (
    <Button asChild size="lg" fullWidth>
      <a href={manifest.url} rel="noopener">
        <DownloadSimpleIcon aria-hidden weight="bold" />
        Download for Android
        {manifest.sizeBytes ? (
          <span className="font-sans font-normal opacity-80 tabular-nums">
            {formatApkSize(manifest.sizeBytes)}
          </span>
        ) : null}
      </a>
    </Button>
  ) : (
    <Button asChild size="lg" fullWidth>
      <Link href={INVITE_REQUEST_HREF}>Request an invite</Link>
    </Button>
  )

  // With the invite already the main button, the footnote doesn't link it a second time.
  const inviteIsTheButton =
    phase === 'ios' || (!manifest && (phase === 'not-opened' || phase === 'not-installed'))

  const openInApp = (filled: boolean) =>
    intentUrl ? (
      <Button asChild size="lg" fullWidth variant={filled ? 'default' : 'secondary'}>
        <a href={intentUrl}>
          <ArrowSquareOutIcon aria-hidden />
          Open in the Revvie app
        </a>
      </Button>
    ) : null

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex h-16 items-center border-b border-border px-4 sm:px-6">
        <Logo href="/" />
      </header>

      <main id="main" className="flex flex-1 justify-center px-4 py-8 sm:py-12">
        <article className="flex w-full max-w-lg flex-col gap-6">
          {imageUrl && (
            <ContentImage
              src={imageUrl}
              alt={imageAlt}
              className="aspect-[16/9] w-full rounded-lg border border-border bg-elevated object-cover"
              decoding="async"
            />
          )}

          <div>
            <p className="type-eyebrow">{eyebrow}</p>
            <h1 className="mt-2 type-display-lg break-words text-text-primary">
              {title}
            </h1>
            {description && (
              <p className="mt-3 type-body break-words text-text-secondary">
                {description}
              </p>
            )}
          </div>

          {facts && facts.length > 0 && <KeyValueList items={facts} columns={2} />}

          <section aria-label="Open in the app" className="flex flex-col gap-3">
            <p
              role="status"
              aria-live="polite"
              className="type-body-dense text-text-secondary empty:hidden"
            >
              {phase === 'opening' && 'Opening the Revvie app…'}
              {phase === 'not-opened' &&
                "The app didn't open. If you have Revvie installed, tap Open in the Revvie app; if not, install it first."}
              {phase === 'not-installed' &&
                "Revvie isn't installed on this phone yet. Install the Android app, then open this link again."}
              {phase === 'ios' &&
                'Revvie is Android only for now. An iPhone version is not available yet.'}
              {phase === 'desktop' &&
                'Revvie is a phone app. Open this link on your Android phone to see it in the app.'}
            </p>

            {phase === 'idle' && (
              <Button asChild size="lg" fullWidth variant="secondary">
                <Link href={DOWNLOAD_HREF}>Get the Revvie app</Link>
              </Button>
            )}

            {phase === 'opening' && (
              <>
                {openInApp(true)}
                {manifest && (
                  <Button asChild size="lg" fullWidth variant="secondary">
                    <a href={manifest.url} rel="noopener">
                      <DownloadSimpleIcon aria-hidden weight="bold" />
                      Download for Android
                    </a>
                  </Button>
                )}
              </>
            )}

            {(phase === 'not-opened' || phase === 'not-installed') && (
              <>
                {download}
                {openInApp(false)}
              </>
            )}

            {phase === 'ios' && (
              <Button asChild size="lg" fullWidth>
                <Link href={INVITE_REQUEST_HREF}>Request an invite</Link>
              </Button>
            )}

            {phase === 'desktop' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 rounded-sm border border-border bg-elevated px-3.5 py-2">
                  <span className="min-w-0 flex-1 truncate type-body-dense text-text-primary">
                    {pageUrl.replace(/^https?:\/\//, '')}
                  </span>
                  <CopyButton value={pageUrl} what="link" />
                </div>
                <Button asChild size="lg" fullWidth variant="secondary">
                  <Link href={DOWNLOAD_HREF}>How to get the Android app</Link>
                </Button>
              </div>
            )}
          </section>

          <p className="type-caption text-text-muted">
            Revvie is in closed beta: anyone can install the app, but signing in needs an
            invite.
            {!inviteIsTheButton && (
              <>
                {' '}
                <Link
                  href={INVITE_REQUEST_HREF}
                  className="text-brand-primary-text underline-offset-4 hover:underline"
                >
                  Request one
                </Link>
                .
              </>
            )}
          </p>
        </article>
      </main>
    </div>
  )
}
