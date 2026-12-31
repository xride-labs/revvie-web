'use client'

import { useState } from 'react'
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { toast } from '@/components/ui/sonner'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ConfirmDialog,
  CopyButton,
  EmptyState,
  ErrorState,
  KeyValueList,
  SectionHeader,
  StatStrip,
  describeError,
} from '@/components/patterns'
import {
  formatMs,
  useResetSlowQueryLogMutation,
  type SlowQueryRow,
  type SlowQuerySnapshot,
} from '@/features/admin/api/platform'

import { AdminDetailSheet } from '../../_components/admin-detail-sheet'
import { formatDateTime } from '../../_lib/moderation'

const n = (v: number) => v.toLocaleString('en-IN')

function statementLabel(row: SlowQueryRow): string {
  const op = row.operation?.trim()
  const table = row.table?.trim()
  if (op && table) return `${op} ${table}`
  return op || table || 'Statement'
}

/**
 * The slow-query log (`GET /admin/perf/slow-queries`): normalised SQL (no parameter values)
 * ranked by total time or by p95, with a reset (`DELETE`). In-memory on the API process.
 */
export function SlowQueriesPanel({
  data,
  isLoading,
  error,
  onRetry,
  retrying,
}: {
  data?: SlowQuerySnapshot
  isLoading: boolean
  error?: unknown
  onRetry: () => void
  retrying: boolean
}) {
  const [order, setOrder] = useState<'total' | 'p95'>('total')
  const [confirmReset, setConfirmReset] = useState(false)
  const [selected, setSelected] = useState<SlowQueryRow | null>(null)
  const [reset, resetState] = useResetSlowQueryLogMutation()

  if (error && !data) {
    return (
      <ErrorState
        what="load the slow-query log"
        error={error}
        onRetry={onRetry}
        retrying={retrying}
      />
    )
  }
  if (isLoading || !data) {
    return (
      <div className="flex flex-col gap-5" aria-busy="true">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-72 w-full rounded-lg" />
      </div>
    )
  }

  if (!data.enabled) {
    return (
      <Card>
        <EmptyState
          bare
          title="Slow-query tracking is off"
          description="The API isn't recording statement timings. Set SLOW_QUERY_TRACKING=true on the API server and restart it to turn it on."
        />
      </Card>
    )
  }

  const rows = order === 'total' ? data.byTotalTime : data.byP95
  const since = formatDateTime(data.since)

  const doReset = async () => {
    try {
      await reset().unwrap()
      toast.success('Slow-query log cleared')
      setConfirmReset(false)
    } catch (err) {
      toast.error('Couldn’t clear the slow-query log', {
        description: describeError(err).message,
      })
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <ErrorState
          variant="banner"
          what="refresh the slow-query log"
          error={error}
          onRetry={onRetry}
          retrying={retrying}
          description="Showing the last numbers that loaded."
        />
      ) : null}

      <StatStrip
        items={[
          { key: 'queries', label: 'Queries recorded', value: data.totalQueries },
          {
            key: 'time',
            label: 'Database time',
            value: formatMs(data.totalDbMs),
            qualifier: 'All recorded queries',
          },
          {
            key: 'slow',
            label: `Slower than ${n(data.thresholdMs)} ms`,
            value: data.slowQueries,
          },
          {
            key: 'tracked',
            label: 'Distinct statements',
            value: data.trackedFingerprints,
            qualifier:
              data.evictedFingerprints > 0
                ? `Limit ${n(data.capacity)}, ${n(data.evictedFingerprints)} dropped`
                : `Limit ${n(data.capacity)}`,
          },
        ]}
      />

      <section aria-labelledby="slow-list" className="flex flex-col gap-3">
        <SectionHeader
          id="slow-list"
          title="Statements"
          description={
            since
              ? `Recorded since ${since} on the API process that answered. SQL is normalised, so no parameter values are shown.`
              : 'SQL is normalised, so no parameter values are shown.'
          }
          action={
            <Button
              variant="destructive-soft"
              size="sm"
              onClick={() => setConfirmReset(true)}
              disabled={data.totalQueries === 0}
            >
              <ArrowCounterClockwiseIcon size={18} aria-hidden />
              Clear log
            </Button>
          }
        />
        <Tabs value={order} onValueChange={(v) => setOrder(v as 'total' | 'p95')}>
          <TabsList variant="segmented" aria-label="Rank statements by" className="w-full sm:w-80">
            <TabsTrigger value="total">By total time</TabsTrigger>
            <TabsTrigger value="p95">By p95</TabsTrigger>
          </TabsList>
        </Tabs>

        <Card padding="none" className="gap-0 overflow-hidden">
          {rows.length === 0 ? (
            <EmptyState
              bare
              title="No statements recorded yet"
              description="Statements show up here once the API has run database queries since the log was last cleared."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table aria-label="Slow statements">
                <TableHeader>
                  <TableRow>
                    <TableHead>Statement</TableHead>
                    <TableHead numeric className="hidden sm:table-cell">Calls</TableHead>
                    <TableHead numeric>Total</TableHead>
                    <TableHead numeric className="hidden md:table-cell">Mean</TableHead>
                    <TableHead numeric>p95</TableHead>
                    <TableHead numeric className="hidden md:table-cell">Max</TableHead>
                    <TableHead numeric className="hidden sm:table-cell">Slow</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.fingerprint}>
                      <TableCell primary>
                        <button
                          type="button"
                          onClick={() => setSelected(row)}
                          className="-mx-1 flex min-h-11 max-w-full flex-col justify-center rounded-sm px-1 text-left focus-visible:outline-2 focus-visible:outline-brand-primary sm:max-w-[28rem]"
                        >
                          <span className="block w-full truncate type-title-sm text-text-primary">
                            {statementLabel(row)}
                          </span>
                          <span className="block w-full truncate font-mono text-xs text-text-muted">
                            {row.sql}
                          </span>
                        </button>
                      </TableCell>
                      <TableCell numeric className="hidden sm:table-cell">{n(row.count)}</TableCell>
                      <TableCell numeric>{formatMs(row.totalMs)}</TableCell>
                      <TableCell numeric className="hidden md:table-cell">{formatMs(row.meanMs)}</TableCell>
                      <TableCell numeric>{formatMs(row.p95Ms)}</TableCell>
                      <TableCell numeric className="hidden md:table-cell">{formatMs(row.maxMs)}</TableCell>
                      <TableCell numeric className="hidden sm:table-cell">{n(row.slowCount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </section>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Clear the slow-query log?"
        description="This resets the statistics on the API process that answers. Other API instances keep theirs. Recording starts again straight away."
        confirmLabel="Clear log"
        destructive
        loading={resetState.isLoading}
        onConfirm={doReset}
      />

      <AdminDetailSheet
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected ? statementLabel(selected) : 'Statement'}
        description={
          selected ? `${n(selected.count)} calls · last ${formatDateTime(selected.lastSeen) ?? '—'}` : undefined
        }
      >
        {selected ? (
          <>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="type-label text-text-muted">Normalised SQL</h3>
                <CopyButton value={selected.sql} label="Copy SQL" what="SQL" size="sm" variant="ghost" />
              </div>
              <pre className="max-h-72 overflow-auto rounded-sm bg-elevated p-3 font-mono text-xs whitespace-pre-wrap break-words text-text-primary">
                {selected.sql}
              </pre>
            </div>
            <KeyValueList
              columns={2}
              items={[
                { label: 'Total time', value: formatMs(selected.totalMs) },
                { label: 'Mean', value: formatMs(selected.meanMs) },
                { label: 'p95', value: formatMs(selected.p95Ms) },
                { label: 'Slowest', value: formatMs(selected.maxMs) },
                { label: 'Slow calls', value: n(selected.slowCount) },
                { label: 'Fingerprint', value: selected.fingerprint, mono: true, copyable: selected.fingerprint },
              ]}
            />
            <div className="flex flex-col gap-2">
              <h3 className="type-label text-text-muted">Called from</h3>
              {selected.routes.length === 0 ? (
                <p className="type-body-dense text-text-secondary">
                  No route recorded (background job or startup).
                </p>
              ) : (
                <ul className="divide-y divide-hairline">
                  {selected.routes.map((r) => (
                    <li
                      key={r.route}
                      className="flex min-h-10 items-center justify-between gap-3 py-2"
                    >
                      <span className="break-all font-mono text-xs text-text-primary">
                        {r.route}
                      </span>
                      <span className="type-body-dense tabular-nums text-text-secondary">
                        {n(r.count)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : null}
      </AdminDetailSheet>
    </div>
  )
}
