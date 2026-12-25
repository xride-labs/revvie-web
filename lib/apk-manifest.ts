import { z } from 'zod'

/**
 * Android APK manifest (docs/web-redesign/06-apk-manifest-contract.md). Client-safe: schema and
 * formatting only. Server fetch: lib/apk-manifest.server.ts. Browser fetch: GET /api/apk-manifest.
 */
export const apkManifestSchema = z
  .object({
    versionName: z.string().min(1),
    versionCode: z.number().int(),
    url: z.string().url(),
    latestUrl: z.string().url().optional(),
    sizeBytes: z.number().int().positive().optional(),
    sha256: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    builtAt: z.string().optional(),
    commit: z.string().optional(),
  })
  .passthrough()

export type ApkManifest = z.infer<typeof apkManifestSchema>

/** Revalidate window: the manifest is served with max-age=60 (contract 06). */
export const APK_MANIFEST_REVALIDATE_SECONDS = 60

export function parseApkManifest(raw: unknown): ApkManifest | null {
  const parsed = apkManifestSchema.safeParse(raw)
  if (!parsed.success) return null
  // Only https downloads.
  if (!parsed.data.url.startsWith('https://')) return null
  return parsed.data
}

export function formatApkSize(sizeBytes?: number): string | null {
  if (!sizeBytes) return null
  return `${Math.round(sizeBytes / 1048576)} MB`
}

/** "1.1.44-b12" -> "Version 1.1.44 (build 12)"; anything else is shown verbatim. */
export function formatApkVersion(versionName: string): string {
  const m = versionName.match(/^(.+)-b(\d+)$/)
  return m ? `Version ${m[1]} (build ${m[2]})` : `Version ${versionName}`
}

/** "Updated 3 hours ago" style, or null when builtAt is missing/invalid. */
export function formatApkBuiltAt(
  builtAt?: string,
  now: Date = new Date(),
): string | null {
  if (!builtAt) return null
  const t = Date.parse(builtAt)
  if (Number.isNaN(t)) return null
  const diff = Math.max(0, now.getTime() - t)
  const min = Math.round(diff / 60000)
  if (min < 1) return 'Updated just now'
  if (min < 60) return `Updated ${min} minute${min === 1 ? '' : 's'} ago`
  const h = Math.round(min / 60)
  if (h < 24) return `Updated ${h} hour${h === 1 ? '' : 's'} ago`
  const d = Math.round(h / 24)
  if (d < 30) return `Updated ${d} day${d === 1 ? '' : 's'} ago`
  return `Updated ${new Date(t).toLocaleDateString('en-IN', { dateStyle: 'medium' })}`
}
