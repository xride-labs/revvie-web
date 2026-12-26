'use client'

import { useState } from 'react'
import { ArrowSquareOutIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CopyButton, PageHeader, SectionHeader } from '@/components/patterns'
import {
  useGetPlatformCacheHealthQuery,
  useGetPlatformSystemMetricsQuery,
  useGetSlowQueryLogQuery,
} from '@/features/admin/api/platform'

import { useTabParam } from '../_lib/use-tab-param'
import { CachePanel } from './_components/cache-panel'
import { OverviewPanel } from './_components/overview-panel'
import { RefreshControls } from './_components/refresh-controls'
import { SlowQueriesPanel } from './_components/slow-queries-panel'
import { TrafficPanel } from './_components/traffic-panel'

const TABS = ['overview', 'traffic', 'cache', 'queries'] as const

// Prometheus scrapes the API origin directly with its bearer token; the BFF is not involved.
const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL ?? '')
  .replace(/\/+$/, '')
  .replace(/\/api$/, '')
const SENTRY_ORG = process.env.NEXT_PUBLIC_SENTRY_ORG ?? ''
const SENTRY_PROJECT = process.env.NEXT_PUBLIC_SENTRY_PROJECT ?? ''

/**
 * Platform monitoring. Everything here is read through the BFF from endpoints gated by the
 * `system:view_analytics` permission. When an endpoint fails the page says so; it never
 * fills in numbers of its own (the old page invented heap and platform values, G-A1).
 */
export default function AdminMonitoringPage() {
  const [tab, setTab] = useTabParam(TABS)
  const [seconds, setSeconds] = useState(30)
  const polling = { pollingInterval: seconds * 1000, skipPollingIfUnfocused: true }

  const usesMetrics = tab === 'overview' || tab === 'traffic'
  const metrics = useGetPlatformSystemMetricsQuery(undefined, { ...polling, skip: !usesMetrics })
  const cache = useGetPlatformCacheHealthQuery(undefined, { ...polling, skip: tab !== 'cache' })
  const slow = useGetSlowQueryLogQuery({ limit: 25 }, { ...polling, skip: tab !== 'queries' })

  const active = tab === 'cache' ? cache : tab === 'queries' ? slow : metrics
  const updatedAt = active.fulfilledTimeStamp
    ? new Date(active.fulfilledTimeStamp).toISOString()
    : null

  const panelProps = <T,>(q: {
    data?: T
    isLoading: boolean
    isFetching: boolean
    isError: boolean
    error?: unknown
    refetch: () => unknown
  }) => ({
    data: q.data,
    isLoading: q.isLoading,
    error: q.isError ? q.error : undefined,
    onRetry: () => void q.refetch(),
    retrying: q.isFetching,
  })

  return (
    <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-5">
      <PageHeader
        title="Monitoring"
        description="Health, traffic, cache and database timings reported by the API. Numbers come from the API process that answers and reset when it restarts."
        actions={
          <RefreshControls
            seconds={seconds}
            onSecondsChange={setSeconds}
            onRefresh={() => void active.refetch()}
            refreshing={active.isFetching && !active.isLoading}
            updatedAt={updatedAt}
          />
        }
      >
        <TabsList variant="line" aria-label="Monitoring sections">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="traffic">Traffic</TabsTrigger>
          <TabsTrigger value="cache">Cache</TabsTrigger>
          <TabsTrigger value="queries">Slow queries</TabsTrigger>
        </TabsList>
      </PageHeader>

      <TabsContent value="overview" className="flex flex-col gap-6">
        <OverviewPanel {...panelProps(metrics)} />
        {(API_ORIGIN || (SENTRY_ORG && SENTRY_PROJECT)) && (
          <section aria-labelledby="tools" className="flex flex-col gap-3">
            <SectionHeader id="tools" title="Other tools" />
            <Card padding="none" className="gap-0 overflow-hidden">
              <ul className="divide-y divide-hairline">
                {API_ORIGIN && (
                  <li className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="type-title-sm text-text-primary">Prometheus endpoint</p>
                      <p className="break-all font-mono text-xs text-text-muted">
                        {API_ORIGIN}/metrics
                      </p>
                      <p className="type-caption text-text-muted">
                        Scrapers must send the API’s metrics bearer token.
                      </p>
                    </div>
                    <CopyButton
                      value={`${API_ORIGIN}/metrics`}
                      label="Copy URL"
                      what="Prometheus URL"
                      variant="secondary"
                      size="sm"
                    />
                  </li>
                )}
                {SENTRY_ORG && SENTRY_PROJECT && (
                  <li className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="type-title-sm text-text-primary">Sentry</p>
                      <p className="type-caption text-text-muted">
                        Errors from the web app, grouped by issue.
                      </p>
                    </div>
                    <Button asChild variant="secondary" size="sm">
                      <a
                        href={`https://sentry.io/organizations/${encodeURIComponent(SENTRY_ORG)}/projects/${encodeURIComponent(SENTRY_PROJECT)}/`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open Sentry
                        <ArrowSquareOutIcon size={18} aria-hidden />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </Button>
                  </li>
                )}
              </ul>
            </Card>
          </section>
        )}
      </TabsContent>
      <TabsContent value="traffic">
        <TrafficPanel {...panelProps(metrics)} />
      </TabsContent>
      <TabsContent value="cache">
        <CachePanel {...panelProps(cache)} />
      </TabsContent>
      <TabsContent value="queries">
        <SlowQueriesPanel {...panelProps(slow)} />
      </TabsContent>
    </Tabs>
  )
}
