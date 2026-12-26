'use client'

import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  CHART_SEMANTIC,
  EmptyState,
  ErrorState,
  SectionHeader,
} from '@/components/patterns'
import { httpClassShares, type SystemMetrics } from '@/features/admin/api/platform'

const CLASS_META = {
  '2xx': { label: 'Success', color: CHART_SEMANTIC.live },
  '3xx': { label: 'Redirect or not modified', color: CHART_SEMANTIC.info },
  '4xx': { label: 'Client error', color: CHART_SEMANTIC.warning },
  '5xx': { label: 'Server error', color: CHART_SEMANTIC.error },
} as const

const n = (v: number) => v.toLocaleString('en-IN')

/**
 * HTTP traffic since the last restart: response classes, methods and the ten busiest routes.
 * The backend's latency buckets are not shown: it adds up cumulative histogram buckets, so
 * those numbers overlap and can't be read as a distribution.
 */
export function TrafficPanel({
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
      <ErrorState what="load traffic" error={error} onRetry={onRetry} retrying={retrying} />
    )
  }
  if (isLoading || !data) {
    return (
      <div className="flex flex-col gap-5" aria-busy="true">
        <Skeleton className="h-44 w-full rounded-lg" />
        <Skeleton className="h-72 w-full rounded-lg" />
      </div>
    )
  }

  const { traffic } = data
  const shares = httpClassShares(traffic.statusCodes)
  const methods = Object.entries(traffic.requestsByMethod).sort((a, b) => b[1] - a[1])

  if (traffic.totalRequests === 0) {
    return (
      <Card>
        <EmptyState
          bare
          title="No requests recorded yet"
          description="The API restarted recently and hasn't served any traffic since."
        />
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <ErrorState
          variant="banner"
          what="refresh traffic"
          error={error}
          onRetry={onRetry}
          retrying={retrying}
          description="Showing the last numbers that loaded."
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section aria-labelledby="classes" className="flex flex-col gap-3">
          <SectionHeader
            id="classes"
            title="Responses by class"
            description={`${n(traffic.totalRequests)} requests since the last restart.`}
          />
          <Card>
            <ul className="flex flex-col gap-3">
              {shares.map((s) => (
                <li key={s.code} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="type-body-dense text-text-primary">
                      <span className="font-display font-semibold">{s.code}</span>{' '}
                      <span className="text-text-secondary">{CLASS_META[s.code].label}</span>
                    </span>
                    <span className="type-body-dense tabular-nums text-text-secondary">
                      {n(s.count)} · {s.pct}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-elevated" aria-hidden>
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${s.pct}%`, background: CLASS_META[s.code].color }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section aria-labelledby="methods" className="flex flex-col gap-3">
          <SectionHeader id="methods" title="Requests by method" />
          <Card padding="none" className="gap-0 overflow-hidden">
            <ul className="divide-y divide-hairline">
              {methods.map(([method, count]) => (
                <li
                  key={method}
                  className="flex min-h-11 items-center justify-between gap-3 px-4"
                >
                  <span className="font-display text-sm font-semibold text-text-primary">
                    {method}
                  </span>
                  <span className="type-body-dense tabular-nums text-text-secondary">
                    {n(count)}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      </div>

      <section aria-labelledby="routes" className="flex flex-col gap-3">
        <SectionHeader
          id="routes"
          title="Busiest routes"
          description="The ten route templates with the most requests. Errors are 4xx and 5xx responses."
        />
        <Card padding="none" className="gap-0 overflow-hidden">
          <div className="overflow-x-auto">
            <Table aria-label="Busiest routes">
              <TableHeader>
                <TableRow>
                  <TableHead>Route</TableHead>
                  <TableHead numeric>Requests</TableHead>
                  <TableHead numeric>Errors</TableHead>
                  <TableHead numeric>Error rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {traffic.topRoutes.map((r) => {
                  const rate = r.count > 0 ? Math.round((r.errorCount / r.count) * 1000) / 10 : 0
                  return (
                    <TableRow key={`${r.method} ${r.route}`}>
                      <TableCell>
                        <span className="mr-2 font-display text-xs font-semibold text-text-secondary">
                          {r.method}
                        </span>
                        <span className="break-all font-mono text-[13px] text-text-primary">
                          {r.route}
                        </span>
                      </TableCell>
                      <TableCell numeric>{n(r.count)}</TableCell>
                      <TableCell numeric>
                        {r.errorCount > 0 ? (
                          <Badge tone="warning" size="sm">
                            {n(r.errorCount)}
                          </Badge>
                        ) : (
                          '0'
                        )}
                      </TableCell>
                      <TableCell numeric>{rate}%</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      </section>
    </div>
  )
}
