import Link from 'next/link'
import { DownloadSimpleIcon as Download } from '@phosphor-icons/react/ssr'

import { Button } from '@/components/ui/button'
import { INVITE_REQUEST_HREF } from '@/config/site'
import {
  formatApkBuiltAt,
  formatApkSize,
  formatApkVersion,
  type ApkManifest,
} from '@/lib/apk-manifest'
import { cn } from '@/lib/utils'
import { CopyButton } from './copy-button'

/**
 * Presentational Android download block. Use <ApkDownload> (server) or <ApkDownloadClient>
 * (client) which fetch the manifest; this renders whatever they got.
 *
 * - manifest present: "Download for Android" (filled) + version/size/updated line + "Request an
 *   invite". `variant="full"` adds the install facts and the SHA-256 line.
 * - manifest null (env unset, fetch failed, bad JSON): no download button; "Request an invite"
 *   stays. No store badges: Revvie is not on the App Store or Play Store.
 */
export interface ApkDownloadViewProps {
  manifest: ApkManifest | null
  variant?: 'compact' | 'full'
  /** Hide the invite link (e.g. when the page already shows one). */
  hideInvite?: boolean
  /** Center the block (hero use). */
  align?: 'start' | 'center'
  /** Colour context: on a photo use 'photo' so text uses ink-on-photo tokens. */
  surface?: 'default' | 'photo'
  className?: string
}

export function ApkDownloadView({
  manifest,
  variant = 'compact',
  hideInvite = false,
  align = 'start',
  surface = 'default',
  className,
}: ApkDownloadViewProps) {
  const muted = surface === 'photo' ? 'text-ink-on-photo-muted' : 'text-text-secondary'
  const meta = manifest
    ? [
        formatApkVersion(manifest.versionName),
        formatApkSize(manifest.sizeBytes),
        formatApkBuiltAt(manifest.builtAt),
      ]
        .filter(Boolean)
        .join(' · ')
    : null

  return (
    <div
      data-slot="apk-download"
      className={cn(
        'flex flex-col gap-3',
        align === 'center' && 'items-center text-center',
        className,
      )}
    >
      {(manifest || !hideInvite) && (
        <div
          className={cn(
            'flex flex-wrap items-center gap-2',
            align === 'center' && 'justify-center',
          )}
        >
          {manifest && (
            <Button asChild size="lg">
              <a href={manifest.url} rel="noopener">
                <Download aria-hidden />
                Download for Android
              </a>
            </Button>
          )}
          {!hideInvite && (
            <Button asChild size="lg" variant={manifest ? 'secondary' : 'default'}>
              <Link href={INVITE_REQUEST_HREF}>Request an invite</Link>
            </Button>
          )}
        </div>
      )}

      {manifest ? (
        <p className={cn('type-caption tabular-nums', muted)}>
          {meta} · Android APK, closed beta
        </p>
      ) : (
        variant === 'full' && (
          <p className={cn('type-caption', muted)}>
            The Android download is not available right now. Please check back soon.
          </p>
        )
      )}

      {manifest && variant === 'full' && (
        <ul
          className={cn(
            'flex max-w-[60ch] flex-col gap-1.5 type-body-dense',
            muted,
            align === 'center' && 'items-center',
          )}
        >
          <li>Android phones only (arm64). An iPhone version is not available yet.</li>
          <li>
            Closed beta: we are inviting riders in small batches, so expect rough edges.
          </li>
          <li>
            Your phone will ask you to allow &ldquo;Install unknown apps&rdquo; for your
            browser the first time.
          </li>
          <li>
            Installed a Revvie build before 25 Dec 2026? Uninstall it once first; later
            builds install over the top. The app does not update itself, so come back here
            for new builds.
          </li>
        </ul>
      )}

      {manifest?.sha256 && variant === 'full' && (
        <div className={cn('flex max-w-full items-center gap-1 type-caption', muted)}>
          <span className="shrink-0">SHA-256</span>
          <code className="min-w-0 truncate font-mono text-[12px]">
            {manifest.sha256}
          </code>
          <CopyButton value={manifest.sha256} what="SHA-256 checksum" />
        </div>
      )}
    </div>
  )
}
