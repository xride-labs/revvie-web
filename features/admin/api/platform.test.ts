import { describe, expect, it } from 'vitest'

import {
  PLATFORM_JOBS,
  PLATFORM_JOB_NAMES,
  cacheHealthSchema,
  formatMs,
  formatUptime,
  httpClassShares,
  overallHealth,
  parseOrThrow,
  slowQuerySnapshotSchema,
  summarizeJobResult,
  systemMetricsSchema,
} from './platform'

const dep = (status: 'up' | 'down' | 'not_configured') => ({
  name: 'x',
  status,
  latencyMs: status === 'not_configured' ? null : 1.2,
  error: status === 'down' ? 'boom' : null,
})

/** Shape of backend `GET /analytics/system-metrics` (MetricsSummary + dependencies). */
const metricsFixture = {
  timestamp: '2026-12-26T00:00:00.000Z',
  uptimeSeconds: 3725,
  uptimeFormatted: '1h 2m 5s',
  system: {
    heapUsedMb: 80,
    heapTotalMb: 120,
    rssMb: 210,
    heapPercent: 67,
    cpuUserSeconds: 12.5,
    cpuSystemSeconds: 3.1,
    nodeVersion: 'v22.11.0',
    platform: 'linux',
  },
  traffic: {
    totalRequests: 100,
    statusCodes: { '2xx': 90, '3xx': 4, '4xx': 5, '5xx': 1 },
    errorRatePct: 6,
    requestsByMethod: { GET: 80, POST: 20 },
    topRoutes: [{ route: '/api/rides', method: 'GET', count: 40, errorCount: 2 }],
    latencyDistribution: [{ range: '<5ms', count: 10 }],
  },
  riding: {
    activeWebsockets: 3,
    activeRides: 1,
    locationPingsTotal: 500,
    sosAlertsTotal: 0,
    ridesStartedTotal: 4,
    ridesCompletedTotal: 3,
  },
  cache: { hitsTotal: 1, missesTotal: 1, hitRatioPct: 50, byType: [], httpRevalidated304: 0 },
  dependencies: { postgres: dep('up'), mongodb: dep('up'), redis: dep('not_configured') },
}

describe('platform schemas', () => {
  it('accepts the backend system-metrics payload', () => {
    const parsed = parseOrThrow(systemMetricsSchema, metricsFixture, 'system metrics')
    expect(parsed.traffic.totalRequests).toBe(100)
    expect(parsed.dependencies.redis.status).toBe('not_configured')
  })

  it('throws a readable error on an unexpected shape instead of half-rendering', () => {
    expect(() => parseOrThrow(systemMetricsSchema, { status: 'ok' }, 'system metrics')).toThrow(
      /system metrics/,
    )
  })

  it('accepts the cache-health and slow-query payloads', () => {
    expect(
      cacheHealthSchema.safeParse({
        hitsTotal: 10,
        missesTotal: 5,
        hitRatioPct: 66.7,
        byType: [{ cache: 'feed', hits: 10, misses: 5, hitRatioPct: 66.7 }],
        httpRevalidated304: 2,
        readCache: { l1Entries: 4, inflight: 0 },
        authSessionEntries: 7,
        generatedAt: '2026-12-26T00:00:00.000Z',
      }).success,
    ).toBe(true)
    const row = {
      fingerprint: 'abc',
      operation: 'SELECT',
      table: null,
      sql: 'SELECT 1',
      count: 3,
      totalMs: 12,
      meanMs: 4,
      p95Ms: 6,
      maxMs: 7,
      slowCount: 0,
      lastSeen: '2026-12-26T00:00:00.000Z',
      routes: [],
    }
    expect(
      slowQuerySnapshotSchema.safeParse({
        enabled: true,
        thresholdMs: 200,
        capacity: 500,
        trackedFingerprints: 1,
        evictedFingerprints: 0,
        since: '2026-12-25T00:00:00.000Z',
        totalQueries: 3,
        totalDbMs: 12,
        slowQueries: 0,
        byTotalTime: [row],
        byP95: [row],
      }).success,
    ).toBe(true)
  })
})

describe('overallHealth', () => {
  it('mirrors the backend /health rule', () => {
    expect(overallHealth({ postgres: dep('up'), mongodb: dep('up'), redis: dep('up') })).toBe('ok')
    expect(
      overallHealth({ postgres: dep('up'), mongodb: dep('not_configured'), redis: dep('up') }),
    ).toBe('ok')
    expect(overallHealth({ postgres: dep('up'), mongodb: dep('down'), redis: dep('up') })).toBe(
      'degraded',
    )
    expect(overallHealth({ postgres: dep('down'), mongodb: dep('up'), redis: dep('up') })).toBe(
      'down',
    )
  })
})

describe('httpClassShares', () => {
  it('computes shares that add up and survives a zero total', () => {
    const shares = httpClassShares({ '2xx': 90, '3xx': 4, '4xx': 5, '5xx': 1 })
    expect(shares.map((s) => s.pct)).toEqual([90, 4, 5, 1])
    expect(httpClassShares({ '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 }).every((s) => s.pct === 0)).toBe(
      true,
    )
  })
})

describe('formatters', () => {
  it('formats uptime without jittering seconds', () => {
    expect(formatUptime(59)).toBe('0m')
    expect(formatUptime(3725)).toBe('1h 2m')
    expect(formatUptime(90000)).toBe('1d 1h')
    expect(formatUptime(-1)).toBe('—')
  })

  it('formats milliseconds by magnitude', () => {
    expect(formatMs(0.4213)).toBe('0.42 ms')
    expect(formatMs(38.4)).toBe('38 ms')
    expect(formatMs(1234)).toBe('1.2 s')
    expect(formatMs(12000)).toBe('12 s')
    expect(formatMs(null)).toBe('—')
  })
})

describe('jobs', () => {
  it('describes every job the backend runner accepts, once', () => {
    expect(PLATFORM_JOBS.map((j) => j.name).sort()).toEqual([...PLATFORM_JOB_NAMES].sort())
  })

  it('summarises the counts a job returned', () => {
    expect(summarizeJobResult({ deleted: 3, errors: [] })).toEqual({
      summary: '3 deleted',
      errors: [],
    })
    expect(summarizeJobResult({ completed: 2, failed: 1, errors: ['case x: timeout'] })).toEqual({
      summary: '2 completed, 1 failed (tried again on the next run)',
      errors: ['case x: timeout'],
    })
    expect(summarizeJobResult({ completed: 0, failed: 0 }).summary).toBe('0 completed')
    expect(summarizeJobResult(undefined).summary).toBe('Finished')
    expect(summarizeJobResult({ something: 'else' }).summary).toBe('Finished')
  })
})
