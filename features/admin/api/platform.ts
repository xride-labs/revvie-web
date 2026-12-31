/**
 * Admin platform ops, stage 3: system metrics, cache health, the slow-query log, the manual
 * job runner and the AI admin session check.
 *
 * Every endpoint exists in the backend:
 * - `GET  /analytics/system-metrics`      src/routes/analytics/analytics.routes.ts
 * - `GET  /health/cache`                  src/routes/health.cache.routes.ts
 * - `GET|DELETE /admin/perf/slow-queries` src/routes/admin/admin.perf.routes.ts
 * - `POST /admin/jobs/:jobName/run`       src/routes/admin/admin.routes.ts (super admin)
 * - `GET  /admin/ai/session`              src/routes/admin/ai-session.routes.ts
 *
 * All requests go through the BFF (`/api/gw`), so the session cookie reaches the backend
 * same-origin. Responses are validated with zod: a shape we don't recognise becomes an error
 * state, never a half-filled screen. Not re-exported from the foundation-owned barrel:
 * import from `@/features/admin/api/platform`.
 */
import { z } from 'zod'

import { adminApi } from '@/core/store/api/services'

import { ADMIN_ENDPOINTS } from '../endpoints'

// ── Schemas (mirrors backend `MetricsSummary`, `SlowQuerySnapshot`, cache route) ─────────

const dependencyStatusSchema = z.enum(['up', 'down', 'not_configured'])

const dependencySchema = z.object({
  name: z.string(),
  status: dependencyStatusSchema,
  latencyMs: z.number().nullable(),
  error: z.string().nullable().optional(),
})

export const systemMetricsSchema = z.object({
  timestamp: z.string(),
  uptimeSeconds: z.number(),
  uptimeFormatted: z.string().optional(),
  system: z.object({
    heapUsedMb: z.number(),
    heapTotalMb: z.number(),
    rssMb: z.number(),
    heapPercent: z.number(),
    cpuUserSeconds: z.number(),
    cpuSystemSeconds: z.number(),
    nodeVersion: z.string(),
    platform: z.string(),
  }),
  traffic: z.object({
    totalRequests: z.number(),
    statusCodes: z.object({
      '2xx': z.number(),
      '3xx': z.number(),
      '4xx': z.number(),
      '5xx': z.number(),
    }),
    errorRatePct: z.number(),
    requestsByMethod: z.record(z.string(), z.number()),
    topRoutes: z.array(
      z.object({
        route: z.string(),
        method: z.string(),
        count: z.number(),
        errorCount: z.number(),
      }),
    ),
  }),
  riding: z.object({
    activeWebsockets: z.number(),
    activeRides: z.number(),
    locationPingsTotal: z.number(),
    sosAlertsTotal: z.number(),
    ridesStartedTotal: z.number(),
    ridesCompletedTotal: z.number(),
  }),
  dependencies: z.object({
    postgres: dependencySchema,
    mongodb: dependencySchema,
    redis: dependencySchema,
  }),
})

const cacheTypeSchema = z.object({
  cache: z.string(),
  hits: z.number(),
  misses: z.number(),
  hitRatioPct: z.number(),
})

export const cacheHealthSchema = z.object({
  hitsTotal: z.number(),
  missesTotal: z.number(),
  hitRatioPct: z.number(),
  byType: z.array(cacheTypeSchema),
  httpRevalidated304: z.number(),
  readCache: z.object({ l1Entries: z.number(), inflight: z.number() }),
  authSessionEntries: z.number(),
  generatedAt: z.string(),
})

const slowQueryRowSchema = z.object({
  fingerprint: z.string(),
  operation: z.string().nullable().optional(),
  table: z.string().nullable().optional(),
  sql: z.string(),
  count: z.number(),
  totalMs: z.number(),
  meanMs: z.number(),
  p95Ms: z.number(),
  maxMs: z.number(),
  slowCount: z.number(),
  lastSeen: z.string(),
  routes: z.array(z.object({ route: z.string(), count: z.number() })),
})

export const slowQuerySnapshotSchema = z.object({
  enabled: z.boolean(),
  thresholdMs: z.number(),
  capacity: z.number(),
  trackedFingerprints: z.number(),
  evictedFingerprints: z.number(),
  since: z.string(),
  totalQueries: z.number(),
  totalDbMs: z.number(),
  slowQueries: z.number(),
  byTotalTime: z.array(slowQueryRowSchema),
  byP95: z.array(slowQueryRowSchema),
})

const aiAdminSessionSchema = z.object({
  user: z.object({
    email: z.string().nullable().optional(),
    name: z.string().nullable().optional(),
    role: z.string(),
  }),
})

export type DependencyStatus = z.infer<typeof dependencyStatusSchema>
export type DependencyCheck = z.infer<typeof dependencySchema>
export type SystemMetrics = z.infer<typeof systemMetricsSchema>
export type CacheHealth = z.infer<typeof cacheHealthSchema>
export type SlowQueryRow = z.infer<typeof slowQueryRowSchema>
export type SlowQuerySnapshot = z.infer<typeof slowQuerySnapshotSchema>
export type AiAdminSession = z.infer<typeof aiAdminSessionSchema>

/** Turns an unexpected payload into an error state instead of a half-rendered screen. */
export function parseOrThrow<T>(schema: z.ZodType<T>, raw: unknown, what: string): T {
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(`The API sent ${what} in a shape this page doesn't recognise.`)
  }
  return parsed.data
}

// ── Jobs (backend `src/jobs/scheduler.ts` → `runJobManually`) ──────────────────────────────

export const PLATFORM_JOB_NAMES = [
  'updateRideStatuses',
  'processDueAccountRecoveries',
  'unfeatureExpiredListings',
  'updateUserStatistics',
  'cleanupExpiredSessions',
  'cleanupStaleDeviceTokens',
  'cleanupOrphanedMedia',
  'cleanupOldRides',
] as const
export type PlatformJobName = (typeof PLATFORM_JOB_NAMES)[number]

export interface PlatformJob {
  name: PlatformJobName
  label: string
  description: string
  /** The cron schedule the backend runs it on (server time). */
  schedule: string
  /** Deletes data. The confirmation says so and uses the destructive button. */
  destructive: boolean
}

export const PLATFORM_JOBS: readonly PlatformJob[] = [
  {
    name: 'updateRideStatuses',
    label: 'Update ride statuses',
    description:
      'Cancels planned rides nobody started within a day of their time, starts rides whose time has just passed, and ends rides abandoned mid-ride.',
    schedule: 'Every 15 minutes',
    destructive: false,
  },
  {
    name: 'processDueAccountRecoveries',
    label: 'Release due account recoveries',
    description:
      'Completes approved recoveries whose seven-day hold has ended. Safe to run again.',
    schedule: 'Every 15 minutes',
    destructive: false,
  },
  {
    name: 'unfeatureExpiredListings',
    label: 'End expired listing boosts',
    description:
      'Takes the featured mark off marketplace listings whose paid or granted boost has run out.',
    schedule: 'Every 15 minutes',
    destructive: false,
  },
  {
    name: 'updateUserStatistics',
    label: 'Recalculate rider statistics',
    description: 'Recounts every rider’s completed rides and stores the new totals.',
    schedule: 'Daily at 01:00',
    destructive: false,
  },
  {
    name: 'cleanupExpiredSessions',
    label: 'Remove expired sessions',
    description: 'Deletes sign-in sessions that have already expired.',
    schedule: 'Daily at 04:00',
    destructive: true,
  },
  {
    name: 'cleanupStaleDeviceTokens',
    label: 'Remove stale push tokens',
    description:
      'Deletes push notification tokens not refreshed for 90 days. Those devices stop getting pushes until the app registers again.',
    schedule: 'Daily at 03:30',
    destructive: true,
  },
  {
    name: 'cleanupOrphanedMedia',
    label: 'Remove orphaned media',
    description:
      'Deletes uploaded images that nothing refers to any more, from Cloudinary and the database.',
    schedule: 'Daily at 03:00',
    destructive: true,
  },
  {
    name: 'cleanupOldRides',
    label: 'Remove old rides',
    description:
      'Deletes completed and cancelled rides older than the retention period, unless a rider pinned them to keep.',
    schedule: 'Daily at 02:00',
    destructive: true,
  },
]

export interface JobRunResult {
  /** Whatever the job returned: `{deleted}`, `{updated, errors}`, `{completed, failed}`... */
  result: unknown
}

const COUNT_LABELS: Record<string, string> = {
  deleted: 'deleted',
  updated: 'updated',
  completed: 'completed',
  failed: 'failed (tried again on the next run)',
  notified: 'notified',
}

/**
 * Plain-language summary of a job result, from the fields the job actually returned:
 * `{deleted: 3, errors: []}` → "3 deleted". Unknown shapes fall back to "Finished".
 */
export function summarizeJobResult(result: unknown): { summary: string; errors: string[] } {
  if (!result || typeof result !== 'object') return { summary: 'Finished', errors: [] }
  const r = result as Record<string, unknown>
  const parts: string[] = []
  for (const [key, label] of Object.entries(COUNT_LABELS)) {
    const v = r[key]
    // "0 failed (tried again on the next run)" reads as a problem that isn't there.
    if (typeof v === 'number' && Number.isFinite(v) && !(key === 'failed' && v === 0)) {
      parts.push(`${v.toLocaleString('en-IN')} ${label}`)
    }
  }
  const errors = Array.isArray(r.errors)
    ? r.errors.filter((e): e is string => typeof e === 'string')
    : []
  return { summary: parts.length ? parts.join(', ') : 'Finished', errors }
}

// ── Health helpers ─────────────────────────────────────────────────────────────────────────

export type OverallHealth = 'ok' | 'degraded' | 'down'

/** Same rule as the backend `/health` handler: Postgres down = down, any other = degraded. */
export function overallHealth(deps: SystemMetrics['dependencies']): OverallHealth {
  if (deps.postgres.status === 'down') return 'down'
  if (deps.mongodb.status === 'down' || deps.redis.status === 'down') return 'degraded'
  return 'ok'
}

/** Share of each HTTP class in the total, rounded to one decimal; zero totals give 0. */
export function httpClassShares(
  codes: SystemMetrics['traffic']['statusCodes'],
): { code: '2xx' | '3xx' | '4xx' | '5xx'; count: number; pct: number }[] {
  const total = codes['2xx'] + codes['3xx'] + codes['4xx'] + codes['5xx']
  return (['2xx', '3xx', '4xx', '5xx'] as const).map((code) => ({
    code,
    count: codes[code],
    pct: total > 0 ? Math.round((codes[code] / total) * 1000) / 10 : 0,
  }))
}

/** "3h 4m" from seconds; the backend's own string includes seconds, which jitters. */
export function formatUptime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '—'
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

/** Milliseconds for tables: "0.42 ms", "38 ms", "1.2 s". */
export function formatMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return '—'
  if (ms >= 1000) return `${(ms / 1000).toFixed(ms >= 10000 ? 0 : 1)} s`
  if (ms >= 10) return `${Math.round(ms)} ms`
  return `${ms.toFixed(2)} ms`
}

// ── Endpoints ──────────────────────────────────────────────────────────────────────────────

export const adminPlatformApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getPlatformSystemMetrics: build.query<SystemMetrics, void>({
      query: () => ({ url: ADMIN_ENDPOINTS.systemMetrics }),
      transformResponse: (raw: unknown) =>
        parseOrThrow(systemMetricsSchema, raw, 'system metrics'),
      providesTags: [{ type: 'AdminMonitoring', id: 'METRICS' }],
      keepUnusedDataFor: 0,
    }),

    getPlatformCacheHealth: build.query<CacheHealth, void>({
      query: () => ({ url: ADMIN_ENDPOINTS.cacheHealth }),
      transformResponse: (raw: unknown) =>
        parseOrThrow(cacheHealthSchema, raw, 'cache metrics'),
      providesTags: [{ type: 'AdminMonitoring', id: 'CACHE' }],
      keepUnusedDataFor: 0,
    }),

    getSlowQueryLog: build.query<SlowQuerySnapshot, { limit?: number } | void>({
      query: (args) => ({
        url: ADMIN_ENDPOINTS.slowQueries,
        params: { limit: args?.limit ?? 20 },
      }),
      transformResponse: (raw: unknown) =>
        parseOrThrow(slowQuerySnapshotSchema, raw, 'the slow-query log'),
      providesTags: [{ type: 'AdminSlowQuery', id: 'LOG' }],
      keepUnusedDataFor: 0,
    }),

    resetSlowQueryLog: build.mutation<{ reset: boolean }, void>({
      query: () => ({ url: ADMIN_ENDPOINTS.slowQueries, method: 'DELETE' }),
      invalidatesTags: [{ type: 'AdminSlowQuery', id: 'LOG' }],
    }),

    runPlatformJob: build.mutation<JobRunResult, PlatformJobName>({
      query: (name) => ({ url: ADMIN_ENDPOINTS.jobRun(name), method: 'POST' }),
      invalidatesTags: [{ type: 'AdminJob', id: 'LIST' }],
    }),

    /** 200 = the signed-in account may open the AI console; 401/403 = it may not. */
    getAiAdminSession: build.query<AiAdminSession, void>({
      query: () => ({ url: ADMIN_ENDPOINTS.aiAdminSession }),
      transformResponse: (raw: unknown) =>
        parseOrThrow(aiAdminSessionSchema, raw, 'the AI admin session'),
      keepUnusedDataFor: 600,
    }),
  }),
})

export const {
  useGetPlatformSystemMetricsQuery,
  useGetPlatformCacheHealthQuery,
  useGetSlowQueryLogQuery,
  useResetSlowQueryLogMutation,
  useRunPlatformJobMutation,
  useGetAiAdminSessionQuery,
} = adminPlatformApi
