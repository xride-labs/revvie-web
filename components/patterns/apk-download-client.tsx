'use client'

import * as React from 'react'

import { Skeleton } from '@/components/ui/skeleton'
import { parseApkManifest, type ApkManifest } from '@/lib/apk-manifest'
import { cn } from '@/lib/utils'
import { ApkDownloadView, type ApkDownloadViewProps } from './apk-download-view'

/**
 * The route already pinned the download host to the manifest host on the server. The env var
 * is normally inlined into the client bundle too, so the check runs again here; if a build
 * was made without it, fall back to the host the (already server-checked) payload names.
 */
function parseFromRoute(json: unknown): ApkManifest | null {
  const envUrl = process.env.NEXT_PUBLIC_APK_MANIFEST_URL
  if (envUrl) return parseApkManifest(json, envUrl)
  const url = (json as { url?: unknown } | null)?.url
  return typeof url === 'string' ? parseApkManifest(json, url) : null
}

/** Loads the manifest through the same-origin /api/apk-manifest route. null = unavailable. */
export function useApkManifest(): { manifest: ApkManifest | null; loading: boolean } {
  const [state, setState] = React.useState<{
    manifest: ApkManifest | null
    loading: boolean
  }>({
    manifest: null,
    loading: true,
  })
  React.useEffect(() => {
    const ctrl = new AbortController()
    fetch('/api/apk-manifest', { signal: ctrl.signal })
      .then(async (res) => (res.status === 200 ? parseFromRoute(await res.json()) : null))
      .catch(() => null)
      .then((manifest) => {
        if (!ctrl.signal.aborted) setState({ manifest, loading: false })
      })
    return () => ctrl.abort()
  }, [])
  return state
}

/** Client fallback of <ApkDownload>: a skeleton until the manifest request answers. */
export function ApkDownloadClient(props: Omit<ApkDownloadViewProps, 'manifest'>) {
  const { manifest, loading } = useApkManifest()
  if (loading) {
    return (
      <div
        role="status"
        aria-label="Checking for the Android download"
        className={cn(
          'flex flex-col gap-3',
          props.align === 'center' && 'items-center',
          props.className,
        )}
      >
        <Skeleton className="h-12 w-60" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
    )
  }
  return <ApkDownloadView manifest={manifest} {...props} />
}
