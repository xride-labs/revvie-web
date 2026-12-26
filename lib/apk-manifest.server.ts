import 'server-only'

import {
  APK_MANIFEST_REVALIDATE_SECONDS,
  parseApkManifest,
  type ApkManifest,
} from './apk-manifest'

/**
 * Fetches the APK manifest on the server with ISR-style caching. Returns null (never throws)
 * when the env var is missing, the fetch fails, or the JSON does not match the contract, so
 * callers simply hide the download button.
 */
export async function getApkManifest(): Promise<ApkManifest | null> {
  const url = process.env.NEXT_PUBLIC_APK_MANIFEST_URL?.trim()
  if (!url) return null
  try {
    const res = await fetch(url, {
      next: { revalidate: APK_MANIFEST_REVALIDATE_SECONDS },
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return null
    return parseApkManifest(await res.json(), url)
  } catch {
    return null
  }
}
