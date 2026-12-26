'use client'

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
  EmptyState,
  ErrorState,
  KeyValueList,
  SectionHeader,
  StatStrip,
} from '@/components/patterns'
import type { CacheHealth } from '@/features/admin/api/platform'

const n = (v: number) => v.toLocaleString('en-IN')

/** Cache hit ratios from `GET /health/cache` (counters since the last restart). */
export function CachePanel({
  data,
  isLoading,
  error,
  onRetry,
  retrying,
}: {
  data?: CacheHealth
  isLoading: boolean
  error?: unknown
  onRetry: () => void
  retrying: boolean
}) {
  if (error && !data) {
    return (
      <ErrorState
        what="load cache health"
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
        <Skeleton className="h-56 w-full rounded-lg" />
      </div>
    )
  }

  const lookups = data.hitsTotal + data.missesTotal

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <ErrorState
          variant="banner"
          what="refresh cache health"
          error={error}
          onRetry={onRetry}
          retrying={retrying}
          description="Showing the last numbers that loaded."
        />
      ) : null}

      <StatStrip
        items={[
          {
            key: 'ratio',
            label: 'Hit ratio',
            value: lookups > 0 ? `${data.hitRatioPct}%` : null,
            qualifier: lookups > 0 ? 'All caches' : 'No lookups yet',
          },
          { key: 'hits', label: 'Hits', value: data.hitsTotal },
          { key: 'misses', label: 'Misses', value: data.missesTotal },
          {
            key: '304',
            label: 'Not modified (304)',
            value: data.httpRevalidated304,
            qualifier: 'Responses the client already had',
          },
        ]}
      />

      <section aria-labelledby="cache-types" className="flex flex-col gap-3">
        <SectionHeader
          id="cache-types"
          title="By cache"
          description="Since the last restart of the API process that answered."
        />
        <Card padding="none" className="gap-0 overflow-hidden">
          {data.byType.length === 0 ? (
            <EmptyState
              bare
              title="No cache lookups yet"
              description="Hits and misses show up here once requests use a cache."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table aria-label="Cache hit ratio by cache">
                <TableHeader>
                  <TableRow>
                    <TableHead>Cache</TableHead>
                    <TableHead numeric>Hits</TableHead>
                    <TableHead numeric>Misses</TableHead>
                    <TableHead numeric>Hit ratio</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.byType.map((c) => (
                    <TableRow key={c.cache}>
                      <TableCell className="font-mono text-[13px]">{c.cache}</TableCell>
                      <TableCell numeric>{n(c.hits)}</TableCell>
                      <TableCell numeric>{n(c.misses)}</TableCell>
                      <TableCell numeric>
                        {c.hits + c.misses > 0 ? `${c.hitRatioPct}%` : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </section>

      <section aria-labelledby="cache-memory" className="flex flex-col gap-3">
        <SectionHeader id="cache-memory" title="In memory right now" />
        <Card>
          <KeyValueList
            columns={3}
            items={[
              { label: 'Read cache entries', value: n(data.readCache.l1Entries) },
              {
                label: 'Reads waiting on a shared load',
                value: n(data.readCache.inflight),
              },
              { label: 'Cached sign-in sessions', value: n(data.authSessionEntries) },
            ]}
          />
        </Card>
      </section>
    </div>
  )
}
