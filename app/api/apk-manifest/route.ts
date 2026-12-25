import { NextResponse } from 'next/server'

import { getApkManifest } from '@/lib/apk-manifest.server'

/**
 * Same-origin, cached copy of the Android APK manifest for client components
 * (ApkDownloadClient). 204 when there is no usable manifest.
 */
export const revalidate = 60

export async function GET() {
  const manifest = await getApkManifest()
  if (!manifest) return new NextResponse(null, { status: 204 })
  return NextResponse.json(manifest, {
    headers: { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' },
  })
}
