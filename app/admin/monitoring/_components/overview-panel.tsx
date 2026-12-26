'use client'

import { Badge, type BadgeTone } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ErrorState,
  KeyValueList,
  SectionHeader,
  StatStrip,
} from '@/components/patterns'
import {
  formatMs,
  formatUptime,
  overallHealth,
  type DependencyCheck,
  type OverallHealth,
  type SystemMetrics,
} from '@/features/admin/api/platform'

const HEALTH: Record<OverallHealth, { label: string; tone: BadgeTone; detail: string }> = {
  ok: {
    label: 'All dependencies up',
    tone: 'live',
    detail: 'PostgreSQL, MongoDB and Redis answered their last check.',
  },
  degraded: {
    label: 'Degraded',
    tone: 'warning',
    detail: 'The API is serving traffic, but MongoDB or Redis failed its last check.',
  },
  down: {
    label: 'Down',
    tone: 'danger',
    detail: 'PostgreSQL failed its last check, so most requests will fail.',
  },
}

const DEPENDENCIES: { key: keyof SystemMetrics['dependencies']; role: string }[] = [
  { key: 'postgres', role: 'Main database' },
  { key: 'mongodb', role: 'Ride tracks and location history' },
  { key: 'redis', role: 'Realtime fan-out and shared cache' },
]

function dependencyBadge(dep: DependencyCheck) {
  if (dep.status === 'up') return <Badge tone="live" dot>Up</Badge>
  if (dep.status === 'down') return <Badge tone="danger" dot>Down</Badge>
  return <Badge tone="neutral">Not configured</Badge>
}

const n = (v: number) => v.toLocaleString('en-IN')

export function OverviewPanel({
  data,
  isLoading,
  error,
  onRetry,
  retrying,
}: {
  data?: SystemMetrics
  isLoading: boolean
  error?: unknown
  onRetry: () => void
  retrying: boolean
}) {
  if (error && !data) {
    return (
      <ErrorState
        what="load system metrics"
        error={error}
        onRetry={onRetry}
        retrying={retrying}
      />
    )
  }

  if (isLoading || !data) {
    return (
      <div className="flex flex-col gap-5" aria-busy="true">
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    )
  }

  const health = HEALTH[overallHealth(data.dependencies)]
  const { system, traffic, riding } = data
  const errorCount = traffic.statusCodes['4xx'] + traffic.statusCodes['5xx']

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <ErrorState
          variant="banner"
          what="refresh system metrics"
          error={error}
          onRetry={onRetry}
          retrying={retrying}
          description="Showing the last numbers that loaded."
        />
      ) : null}

      <Card className="gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="type-headline text-text-primary">API status</h2>
            <Badge tone={health.tone} dot>
              {health.label}
            </Badge>
          </div>
          <p className="type-body-dense text-text-secondary">{health.detail}</p>
        </div>
        <p className="type-caption text-text-muted sm:text-right">
          Up {formatUptime(data.uptimeSeconds)} · Node {system.nodeVersion} on{' '}
          {system.platform}
        </p>
      </Card>

      <section aria-labelledby="traffic-now" className="flex flex-col gap-3">
        <SectionHeader
          id="traffic-now"
          title="Since the last restart"
          description="Counters live in the API process and start again from zero when it restarts. With several API instances, each one reports its own."
        />
        <StatStrip
          items={[
            { key: 'requests', label: 'Requests', value: traffic.totalRequests },
            {
              key: 'errors',
              label: 'Error responses',
              value: errorCount,
              qualifier: `${traffic.errorRatePct}% of requests, 4xx and 5xx`,
            },
            {
              key: 'rides',
              label: 'Rides in progress',
              value: riding.activeRides,
              qualifier: 'Right now',
            },
            {
              key: 'sockets',
              label: 'Live connections',
              value: riding.activeWebsockets,
              qualifier: 'Right now',
            },
          ]}
        />
      </section>

      <section aria-labelledby="deps" className="flex flex-col gap-3">
        <SectionHeader
          id="deps"
          title="Dependencies"
          description="Pinged by the API each time this page loads metrics."
        />
        <Card padding="none" className="gap-0 overflow-hidden">
          <ul className="divide-y divide-hairline">
            {DEPENDENCIES.map(({ key, role }) => {
              const dep = data.dependencies[key]
              return (
                <li
                  key={key}
                  className="flex min-h-14 flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="type-title-sm text-text-primary">{dep.name}</p>
                    <p className="type-caption text-text-muted">{role}</p>
                    {dep.error ? (
                      <p className="mt-1 break-words type-caption text-error-text">
                        {dep.error}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="type-body-dense tabular-nums text-text-secondary">
                      {dep.latencyMs === null ? '—' : formatMs(dep.latencyMs)}
                    </span>
                    {dependencyBadge(dep)}
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="process" className="flex flex-col gap-3">
          <SectionHeader id="process" title="API process" />
          <Card className="gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className="type-label text-text-muted">Heap in use</span>
                <span className="type-body-dense tabular-nums text-text-primary">
                  {n(system.heapUsedMb)} of {n(system.heapTotalMb)} MB ({system.heapPercent}%)
                </span>
              </div>
              <Progress
                value={system.heapPercent}
                aria-label={`Heap in use, ${system.heapPercent} percent`}
              />
            </div>
            <KeyValueList
              columns={2}
              items={[
                { label: 'Resident memory', value: `${n(system.rssMb)} MB` },
                {
                  label: 'CPU time',
                  value: `${n(system.cpuUserSeconds)} s user · ${n(system.cpuSystemSeconds)} s system`,
                },
              ]}
            />
          </Card>
        </section>

        <section aria-labelledby="riding" className="flex flex-col gap-3">
          <SectionHeader id="riding" title="Riding activity since restart" />
          <Card>
            <KeyValueList
              columns={2}
              items={[
                { label: 'Rides started', value: n(riding.ridesStartedTotal) },
                { label: 'Rides completed', value: n(riding.ridesCompletedTotal) },
                { label: 'Location updates received', value: n(riding.locationPingsTotal) },
                { label: 'SOS alerts raised', value: n(riding.sosAlertsTotal) },
              ]}
            />
          </Card>
        </section>
      </div>
    </div>
  )
}
