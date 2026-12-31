'use client'

import Link from 'next/link'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
  CHART_SERIES,
  ChartLegend,
  EmptyState,
  ErrorState,
  PageHeader,
  SectionHeader,
  StatStrip,
  TableSkeletonRows,
  chartAxisProps,
  chartBarRadius,
  chartGridProps,
  chartTooltipProps,
} from '@/components/patterns'
import { BrandPage, BrandPageGate, type ActiveBusiness } from '@/components/brand/brand-page'
import { hasBrandPermission } from '@/components/brand/brand-access'
import {
  clickThroughRate,
  formatCount,
  formatDateRange,
  formatPercent,
} from '@/components/brand/format'
import { campaignBadge } from '@/components/brand/campaign-status'
import { useGetBusinessAnalyticsQuery, useGetCampaignsQuery } from '@/features/business/api'

/**
 * Brand analytics. The backend exposes all-time totals (`GET /business/:id/analytics`) and
 * per-campaign impression/click counters (`GET /business/:id/campaigns`); there is no time
 * series, so nothing here is plotted over time.
 */
export default function BrandAnalyticsPage() {
  return <BrandPageGate>{(active) => <Analytics {...active} />}</BrandPageGate>
}

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s
}

const count = (n: number, noun: string) => `${formatCount(n)} ${noun}${n === 1 ? '' : 's'}`

function Analytics({ business, businessId, viewer }: ActiveBusiness) {
  const verified = business.verification === 'APPROVED'
  const canDeals = hasBrandPermission(viewer, 'business:manage_deals')
  const analytics = useGetBusinessAnalyticsQuery(businessId)
  const campaigns = useGetCampaignsQuery(businessId, { skip: !canDeals })

  const a = analytics.data
  const ctr = a ? clickThroughRate(a.totalClicks, a.totalImpressions) : null
  const rows = [...(campaigns.data ?? [])].sort((x, y) => y.impressionCount - x.impressionCount)
  const chartRows = rows
    .filter((c) => c.impressionCount > 0 || c.clickCount > 0)
    .slice(0, 8)
    .map((c) => ({
      name: truncate(c.title, 18),
      Impressions: c.impressionCount,
      Clicks: c.clickCount,
    }))

  return (
    <BrandPage>
      <PageHeader
        title="Analytics"
        description="All-time totals for your business. Revvie does not keep a daily history for brands yet, so there are no trends over time."
      />

      <div className="flex flex-col gap-8">
        {analytics.isError ? (
          <ErrorState
            variant="panel"
            what="load analytics"
            error={analytics.error}
            onRetry={analytics.refetch}
            retrying={analytics.isFetching}
          />
        ) : (
          <StatStrip
            items={[
              {
                key: 'impressions',
                label: 'Ad impressions',
                value: a?.totalImpressions ?? null,
                qualifier: 'All time',
                loading: analytics.isLoading,
              },
              {
                key: 'clicks',
                label: 'Ad clicks',
                value: a?.totalClicks ?? null,
                qualifier: 'All time',
                loading: analytics.isLoading,
              },
              {
                key: 'ctr',
                label: 'Click-through rate',
                value: a ? formatPercent(ctr, 2) : null,
                qualifier: a && ctr === null ? 'No impressions yet' : 'Clicks ÷ impressions',
                loading: analytics.isLoading,
              },
              {
                key: 'listings',
                label: 'Marketplace listings',
                value: a?.listings ?? null,
                qualifier: a
                  ? `${count(a.campaigns, 'campaign')} · ${count(a.discounts, 'discount')}`
                  : undefined,
                loading: analytics.isLoading,
              },
            ]}
          />
        )}

        {canDeals ? (
          <section aria-labelledby="by-campaign" className="flex flex-col gap-4">
            <SectionHeader
              id="by-campaign"
              title="By campaign"
              description="Impressions and clicks each campaign has collected since it started."
            />

            {campaigns.isError ? (
              <ErrorState
                variant="panel"
                what="load campaigns"
                error={campaigns.error}
                onRetry={campaigns.refetch}
                retrying={campaigns.isFetching}
              />
            ) : campaigns.isLoading ? (
              <Skeleton className="h-64 rounded-lg" />
            ) : rows.length === 0 ? (
              <EmptyState
                title="No campaigns yet"
                description="Create a campaign to see how often riders see and tap it."
                action={
                  <Button asChild size="sm">
                    <Link href="/brand/campaigns/create">New campaign</Link>
                  </Button>
                }
              />
            ) : (
              <>
                {chartRows.length > 0 ? (
                  <Card>
                    <figure className="flex flex-col gap-3">
                      <figcaption className="sr-only">
                        Bar chart of impressions and clicks for your top {chartRows.length}{' '}
                        campaigns. The same numbers are in the table below.
                      </figcaption>
                      <ChartLegend
                        items={[
                          { label: 'Impressions', color: CHART_SERIES[0] },
                          { label: 'Clicks', color: CHART_SERIES[1] },
                        ]}
                      />
                      <div className="h-64 w-full" aria-hidden>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartRows} margin={{ top: 4, right: 4, left: -12, bottom: 0 }}>
                            <CartesianGrid {...chartGridProps} />
                            <XAxis dataKey="name" {...chartAxisProps} interval={0} />
                            <YAxis {...chartAxisProps} allowDecimals={false} />
                            <Tooltip {...chartTooltipProps} />
                            <Bar dataKey="Impressions" fill={CHART_SERIES[0]} radius={chartBarRadius} />
                            <Bar dataKey="Clicks" fill={CHART_SERIES[1]} radius={chartBarRadius} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </figure>
                  </Card>
                ) : (
                  <p className="type-body-dense text-text-secondary">
                    None of your campaigns has been shown to riders yet.
                  </p>
                )}

                <Card padding="none" className="overflow-hidden">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Campaign</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead numeric>Impressions</TableHead>
                          <TableHead numeric>Clicks</TableHead>
                          <TableHead numeric>Click-through</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {campaigns.isFetching && !campaigns.data ? (
                          <TableSkeletonRows columns={5} rows={3} />
                        ) : (
                          rows.map((c) => {
                            const badge = campaignBadge(c, verified)
                            return (
                              <TableRow key={c.id}>
                                <TableCell className="max-w-[280px]">
                                  <span className="block truncate text-text-primary">{c.title}</span>
                                  <span className="block type-caption text-text-secondary">
                                    {formatDateRange(c.startsAt, c.endsAt)}
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <Badge tone={badge.tone} size="sm">
                                    {badge.label}
                                  </Badge>
                                </TableCell>
                                <TableCell numeric>{formatCount(c.impressionCount)}</TableCell>
                                <TableCell numeric>{formatCount(c.clickCount)}</TableCell>
                                <TableCell numeric>
                                  {formatPercent(clickThroughRate(c.clickCount, c.impressionCount), 2)}
                                </TableCell>
                              </TableRow>
                            )
                          })
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </Card>
              </>
            )}
          </section>
        ) : (
          <p className="type-body-dense text-text-secondary">
            Per-campaign numbers need the deals and campaigns permission.
          </p>
        )}
      </div>
    </BrandPage>
  )
}
