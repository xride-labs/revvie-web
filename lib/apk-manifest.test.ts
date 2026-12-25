import { describe, expect, it } from 'vitest'

import {
  formatApkBuiltAt,
  formatApkSize,
  formatApkVersion,
  parseApkManifest,
} from './apk-manifest'

const valid = {
  versionName: '1.1.44-b12',
  versionCode: 1012,
  url: 'https://example.blob.vercel-storage.com/downloads/android/revvie-1.1.44-b12-1012.apk',
  latestUrl:
    'https://example.blob.vercel-storage.com/downloads/android/revvie-latest.apk',
  sizeBytes: 90177536,
  sha256: 'a'.repeat(64),
  builtAt: '2026-12-25T18:02:11.123Z',
  commit: 'f'.repeat(40),
  someFutureField: true,
}

describe('apk manifest (contract 06)', () => {
  it('accepts the documented shape and tolerates extra fields', () => {
    const m = parseApkManifest(valid)
    expect(m?.versionCode).toBe(1012)
    expect(m?.url).toBe(valid.url)
  })

  it('rejects missing urls, non-https downloads and junk', () => {
    expect(parseApkManifest({ ...valid, url: undefined })).toBeNull()
    expect(parseApkManifest({ ...valid, url: 'http://example.com/a.apk' })).toBeNull()
    expect(parseApkManifest(null)).toBeNull()
    expect(parseApkManifest('nope')).toBeNull()
    expect(parseApkManifest({ ...valid, sha256: 'XYZ' })).toBeNull()
  })

  it('formats size, version and build time for display', () => {
    expect(formatApkSize(90177536)).toBe('86 MB')
    expect(formatApkSize(undefined)).toBeNull()
    expect(formatApkVersion('1.1.44-b12')).toBe('Version 1.1.44 (build 12)')
    expect(formatApkVersion('2.0.0')).toBe('Version 2.0.0')
    const now = new Date('2026-12-25T21:02:11.123Z')
    expect(formatApkBuiltAt(valid.builtAt, now)).toBe('Updated 3 hours ago')
    expect(formatApkBuiltAt('not a date', now)).toBeNull()
  })
})
