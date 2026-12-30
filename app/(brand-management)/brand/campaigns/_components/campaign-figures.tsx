'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import {
  CHART_SERIES,
  ErrorState,
  StatStrip,
  chartAxisProps,
  chartBarRadius,
  chartGridProps,
  chartTooltipProps,
} from '@/components/patterns'
import { fillDays } from '@/components/brand/campaign-audience'
import { formatCount, formatPaise, formatPercent } from '@/components/brand/format'
import { useGetCampaignStatsQuery } from '@/features/business/api'
import type { AdCampaign } from '@/entities/business/model'

const dayLabel = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

/** What one campaign has done: who saw it, what they did, and views for each recent day. */
export function CampaignFigures({
  businessId,
  campaign,
  onClose,
}: {
  businessId: string
  campaign: AdCampaign
  onClose: () => void
}) {
  const stats = useGetCampaignStatsQuery(
    { businessId, campaignId: campaign.id },
    { refetchOnMountOrArgChange: true },
  )
  const s = stats.data
  const rows = s
    ? fillDays(s.daily, campaign.startsAt, campaign.endsAt).map((d) => ({
        day: dayLabel.format(new Date(`${d.day}T00:00:00Z`)),
        Views: d.impressions,
        Taps: d.clicks,
      }))
    : []

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent size="lg" className="max-h-[calc(100dvh-48px)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="break-words">{campaign.title}</DialogTitle>
          <DialogDescription>
            Since the campaign started. Views are metered at ₹60 per 1,000; nothing is
            charged yet.
          </DialogDescription>
        </DialogHeader>

        {stats.isError ? (
          <ErrorState
            variant="panel"
            what="load these figures"
            error={stats.error}
            onRetry={stats.refetch}
            retrying={stats.isFetching}
          />
        ) : !s ? (
          <div className="flex flex-col gap-4" aria-busy>
            <Skeleton className="h-24 rounded-lg" />
            <Skeleton className="h-24 rounded-lg" />
            <Skeleton className="h-52 rounded-lg" />
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <StatStrip
              items={[
                { key: 'views', label: 'Views', value: s.impressions },
                { key: 'reach', label: 'Riders reached', value: s.reach },
                { key: 'taps', label: 'Taps', value: s.clicks },
                {
                  key: 'rate',
                  label: 'Tap rate',
                  value: formatPercent(s.impressions ? s.ctr * 100 : null),
                },
              ]}
            />
            <StatStrip
              items={[
                {
                  key: 'spent',
                  label: 'Spent',
                  value: formatPaise(s.spentPaise),
                  qualifier:
                    s.budgetPaise > 0 ? `of ${formatPaise(s.budgetPaise)}` : 'No limit',
                },
                { key: 'hides', label: 'Hid it', value: s.hides },
                { key: 'reports', label: 'Reports', value: s.reports },
              ]}
            />

            {s.impressions === 0 ? (
              <p className="type-body-dense text-text-secondary">
                No views yet. The chart appears once riders see the ad.
              </p>
            ) : rows.length > 0 ? (
              <figure className="flex flex-col gap-2">
                <figcaption className="type-title-sm text-text-primary">
                  Views each day
                </figcaption>
                <div className="h-52 w-full" aria-hidden>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={rows}
                      margin={{ top: 4, right: 4, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid {...chartGridProps} />
                      <XAxis dataKey="day" {...chartAxisProps} minTickGap={16} />
                      <YAxis {...chartAxisProps} allowDecimals={false} />
                      <Tooltip {...chartTooltipProps} />
                      <Bar
                        dataKey="Views"
                        fill={CHART_SERIES[0]}
                        radius={chartBarRadius}
                        maxBarSize={28}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <table className="sr-only">
                  <caption>Views and taps each day</caption>
                  <thead>
                    <tr>
                      <th>Day</th>
                      <th>Views</th>
                      <th>Taps</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.day}>
                        <td>{r.day}</td>
                        <td>{formatCount(r.Views)}</td>
                        <td>{formatCount(r.Taps)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </figure>
            ) : null}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
