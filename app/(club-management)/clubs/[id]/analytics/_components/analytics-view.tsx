'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import {
  CHART_SERIES,
  ChartLegend,
  EmptyState,
  ErrorState,
  PageHeader,
  RIDE_STATUS_CHART_COLOR,
  SectionHeader,
  SortableTableHead,
  StatStrip,
  TableMessageRow,
  TablePagination,
  chartAxisProps,
  chartBarRadius,
  chartGridProps,
  chartLineProps,
  chartTooltipProps,
  describeError,
  type SortState,
} from '@/components/patterns'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useGetClubAnalyticsReportQuery } from '@/features/club-console/api'
import {
  MEMBER_STATUS_COPY,
  PERIOD_COPY,
  formatNumber,
  formatPrice,
  hasSignal,
  rideBreakdownRows,
  roleLabel,
  trimEmptyHours,
} from '@/features/club-console/lib'
import {
  ANALYTICS_PERIODS,
  type AnalyticsPeriod,
  type ClubAnalyticsReport,
} from '@/features/club-console/schemas'
import { useGetClubQuery } from '@/features/clubs/api'
import { formatRelativeTime, useNow } from '@/shared/lib/relative-time'

import { ClubsPage, PersonCell, isMissingClub } from '../../../_components/club-ui'

const CHART_HEIGHT = 240

/** A chart panel: title, optional legend, the chart, and a text summary for screen readers. */
function ChartCard({
  title,
  description,
  summary,
  legend,
  empty,
  children,
}: {
  title: string
  description?: string
  summary: string
  legend?: React.ReactNode
  empty: boolean
  children: React.ReactElement
}) {
  return (
    <Card padding="lg" className="gap-3">
      <SectionHeader title={title} description={description} as="h2" className="pb-0" />
      {empty ? (
        <EmptyState bare className="py-10" title="No data for this period" />
      ) : (
        <figure className="flex flex-col gap-3">
          <div role="img" aria-label={summary} style={{ height: CHART_HEIGHT }}>
            <ResponsiveContainer width="100%" height="100%">
              {children}
            </ResponsiveContainer>
          </div>
          {legend}
          <figcaption className="sr-only">{summary}</figcaption>
        </figure>
      )}
    </Card>
  )
}

type MemberSortKey = 'lastActive' | 'messages'

function MemberActivity({ report }: { report: ClubAnalyticsReport }) {
  const now = useNow()
  const [sort, setSort] = useState<SortState<MemberSortKey>>({
    key: 'lastActive',
    direction: 'desc',
  })
  const [page, setPage] = useState(1)
  const pageSize = 20

  const value = (m: ClubAnalyticsReport['members'][number]) =>
    sort.key === 'messages'
      ? m.messageCount
      : m.lastInteractionAt
        ? new Date(m.lastInteractionAt).getTime()
        : 0
  const rows = [...report.members].sort((a, b) =>
    sort.direction === 'asc' ? value(a) - value(b) : value(b) - value(a),
  )
  const visible = rows.slice((page - 1) * pageSize, page * pageSize)

  return (
    <section aria-labelledby="member-activity-heading">
      <SectionHeader
        id="member-activity-heading"
        title="Member activity"
        description="Every member, with their last action in the club and chat messages sent."
      />
      <Card padding="none" className="overflow-hidden">
        <Table aria-label="Member activity">
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead className="hidden md:table-cell">Role</TableHead>
              <TableHead className="hidden sm:table-cell">Status</TableHead>
              <SortableTableHead
                label="Last active"
                sortKey="lastActive"
                sort={sort}
                onSortChange={(next) => {
                  setSort(next)
                  setPage(1)
                }}
              />
              <SortableTableHead
                label="Messages"
                sortKey="messages"
                numeric
                sort={sort}
                onSortChange={(next) => {
                  setSort(next)
                  setPage(1)
                }}
                className="hidden lg:table-cell"
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.length === 0 ? (
              <TableMessageRow colSpan={5}>
                <EmptyState bare title="No members yet" />
              </TableMessageRow>
            ) : (
              visible.map((m) => {
                const status = MEMBER_STATUS_COPY[m.status]
                return (
                  <TableRow key={m.userId}>
                    <TableCell>
                      <PersonCell
                        id={m.userId}
                        name={m.user?.name}
                        avatar={m.user?.avatar}
                      />
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {roleLabel(m.role) ?? '—'}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge tone={status.tone} size="sm">
                        {status.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-text-secondary">
                      {formatRelativeTime(m.lastInteractionAt, now, 'Never')}
                    </TableCell>
                    <TableCell numeric className="hidden lg:table-cell">
                      {formatNumber(m.messageCount)}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
        {rows.length > pageSize && (
          <TablePagination
            page={page}
            pageSize={pageSize}
            total={rows.length}
            onPageChange={setPage}
            itemLabel="members"
          />
        )}
      </Card>
    </section>
  )
}

function Report({
  report,
  period,
}: {
  report: ClubAnalyticsReport
  period: AnalyticsPeriod
}) {
  const s = report.summary
  const periodLabel = PERIOD_COPY[period].long
  const growth = report.growthTimeline
  const statusRows = rideBreakdownRows(report.ridesBreakdown)
  const hours = trimEmptyHours(report.peakRidingHours)
  const days = report.peakRidingDays
  const peakDay = days.find((d) => d.isPeak)

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Members" className="flex flex-col gap-3">
        <h2 className="type-label text-text-muted">Members</h2>
        <StatStrip
          items={[
            { key: 'total', label: 'Total', value: s.totalMembers, qualifier: 'Now' },
            {
              key: 'new',
              label: 'New members',
              value: s.newMembersInPeriod,
              qualifier: periodLabel,
            },
            {
              key: 'week',
              label: 'Active this week',
              value: s.activeWeek,
              qualifier: 'Last 7 days',
            },
            {
              key: 'dormant',
              label: 'Dormant',
              value: s.dormant,
              qualifier: 'No activity for 30 days',
            },
          ]}
        />
      </section>

      <section aria-label="Rides" className="flex flex-col gap-3">
        <h2 className="type-label text-text-muted">Rides · {periodLabel}</h2>
        <StatStrip
          items={[
            { key: 'rides', label: 'Total', value: s.totalRides },
            {
              key: 'completion',
              label: 'Completed',
              value: s.completionRate,
              unit: '%',
              qualifier:
                s.completedRides !== null
                  ? `${formatNumber(s.completedRides)} rides`
                  : undefined,
            },
            {
              key: 'distance',
              label: 'Distance',
              value: s.totalClubDistanceKm,
              unit: 'km',
              format: (v) => v.toLocaleString('en-IN', { maximumFractionDigits: 1 }),
            },
            {
              key: 'hours',
              label: 'Saddle time',
              value: s.totalSaddleHours,
              unit: 'h',
              format: (v) => v.toLocaleString('en-IN', { maximumFractionDigits: 1 }),
            },
          ]}
        />
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard
          title="Member growth"
          description={periodLabel}
          empty={!hasSignal(growth, (g) => g.cumulative ?? g.newMembers)}
          summary={`Members grew to ${formatNumber(growth.at(-1)?.cumulative ?? s.totalMembers)}, with ${formatNumber(s.newMembersInPeriod)} new in the period.`}
          legend={
            <ChartLegend
              items={[
                { label: 'Total members', color: CHART_SERIES[0] },
                { label: 'Joined', color: CHART_SERIES[2] },
              ]}
            />
          }
        >
          <ComposedChart
            data={growth}
            margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
          >
            <CartesianGrid {...chartGridProps} />
            <XAxis dataKey="label" {...chartAxisProps} minTickGap={16} />
            <YAxis {...chartAxisProps} allowDecimals={false} />
            <Tooltip {...chartTooltipProps} />
            <Bar
              dataKey="newMembers"
              name="Joined"
              fill={CHART_SERIES[2]}
              radius={chartBarRadius}
            />
            <Line
              dataKey="cumulative"
              name="Total members"
              type="monotone"
              stroke={CHART_SERIES[0]}
              dot={growth.length <= 12 ? { r: 2.5 } : false}
              {...chartLineProps}
            />
          </ComposedChart>
        </ChartCard>

        <ChartCard
          title="Rides by status"
          description={periodLabel}
          empty={statusRows.length === 0}
          summary={statusRows.map((r) => `${r.label}: ${r.value}`).join(', ')}
        >
          <BarChart
            data={statusRows}
            layout="vertical"
            margin={{ top: 8, right: 16, bottom: 0, left: 8 }}
          >
            <CartesianGrid {...chartGridProps} vertical horizontal={false} />
            <XAxis type="number" {...chartAxisProps} allowDecimals={false} />
            <YAxis type="category" dataKey="label" {...chartAxisProps} width={84} />
            <Tooltip {...chartTooltipProps} />
            <Bar dataKey="value" name="Rides" radius={[0, 2, 2, 0]}>
              {statusRows.map((r) => (
                <Cell key={r.key} fill={RIDE_STATUS_CHART_COLOR[r.key]} />
              ))}
            </Bar>
          </BarChart>
        </ChartCard>

        <ChartCard
          title="Busiest days"
          description={peakDay ? `Most rides on ${peakDay.day}` : periodLabel}
          empty={!hasSignal(days, (d) => d.rides)}
          summary={days.map((d) => `${d.day}: ${d.rides}`).join(', ')}
        >
          <BarChart data={days} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid {...chartGridProps} />
            <XAxis dataKey="day" {...chartAxisProps} />
            <YAxis {...chartAxisProps} allowDecimals={false} />
            <Tooltip {...chartTooltipProps} />
            <Bar dataKey="rides" name="Rides" radius={chartBarRadius}>
              {days.map((d) => (
                <Cell key={d.day} fill={d.isPeak ? CHART_SERIES[0] : CHART_SERIES[2]} />
              ))}
            </Bar>
          </BarChart>
        </ChartCard>

        <ChartCard
          title="Start times"
          description="Rides by scheduled start hour"
          empty={hours.length === 0}
          summary={hours
            .filter((h) => h.rides > 0)
            .map((h) => `${h.label}: ${h.rides}`)
            .join(', ')}
        >
          <BarChart data={hours} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid {...chartGridProps} />
            <XAxis dataKey="label" {...chartAxisProps} minTickGap={8} />
            <YAxis {...chartAxisProps} allowDecimals={false} />
            <Tooltip {...chartTooltipProps} />
            <Bar
              dataKey="rides"
              name="Rides"
              fill={CHART_SERIES[0]}
              radius={chartBarRadius}
            />
          </BarChart>
        </ChartCard>
      </div>

      <section aria-label="Community" className="flex flex-col gap-3">
        <h2 className="type-label text-text-muted">Community and events · all time</h2>
        <StatStrip
          items={[
            {
              key: 'avg',
              label: 'Riders per ride',
              value: s.avgParticipantsPerRide,
              qualifier: periodLabel,
              format: (v) => v.toLocaleString('en-IN', { maximumFractionDigits: 1 }),
            },
            { key: 'messages', label: 'Chat messages', value: s.totalMessages },
            {
              key: 'events',
              label: 'Events',
              value: report.eventsSummary?.totalEvents ?? null,
            },
            {
              key: 'revenue',
              label: 'Ticket revenue',
              value: report.eventsSummary?.revenue ?? null,
              format: (v) => formatPrice(v),
              qualifier:
                report.eventsSummary?.totalTicketsSold != null
                  ? `${formatNumber(report.eventsSummary.totalTicketsSold)} tickets`
                  : undefined,
            },
          ]}
        />
      </section>

      <section aria-labelledby="leaderboard-heading">
        <SectionHeader
          id="leaderboard-heading"
          title="Most active riders"
          description="Top 10 by rides joined, distance and chat activity (all time)."
        />
        <Card padding="none" className="overflow-hidden">
          <Table aria-label="Most active riders">
            <TableHeader>
              <TableRow>
                <TableHead numeric className="w-12">
                  #
                </TableHead>
                <TableHead>Rider</TableHead>
                <TableHead numeric>Rides</TableHead>
                <TableHead numeric className="hidden sm:table-cell">
                  Distance
                </TableHead>
                <TableHead numeric className="hidden md:table-cell">
                  Messages
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.leaderboard.length === 0 ? (
                <TableMessageRow colSpan={5}>
                  <EmptyState bare title="No ride activity yet" />
                </TableMessageRow>
              ) : (
                report.leaderboard.map((r, i) => {
                  const km = r.totalKm ?? r.totalDistanceKm ?? null
                  return (
                    <TableRow key={r.userId}>
                      <TableCell numeric className="text-text-muted">
                        {i + 1}
                      </TableCell>
                      <TableCell>
                        <PersonCell
                          id={r.userId}
                          name={r.name}
                          avatar={r.avatar}
                          caption={r.role ?? undefined}
                        />
                      </TableCell>
                      <TableCell numeric>{formatNumber(r.ridesJoined)}</TableCell>
                      <TableCell numeric className="hidden sm:table-cell">
                        {km !== null ? `${formatNumber(km)} km` : '—'}
                      </TableCell>
                      <TableCell numeric className="hidden md:table-cell">
                        {formatNumber(r.messageCount)}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </Card>
      </section>

      <MemberActivity report={report} />
    </div>
  )
}

function ReportSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading analytics">
      <Skeleton className="h-[88px] w-full rounded-lg" />
      <Skeleton className="h-[88px] w-full rounded-lg" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-80 w-full rounded-lg" />
        <Skeleton className="h-80 w-full rounded-lg" />
      </div>
    </div>
  )
}

/**
 * `/clubs/[id]/analytics`: `GET /clubs/:id/analytics?period=` (needs
 * `club:view_analytics`). Every number and chart point comes from that response; periods
 * re-query the API. Nothing is computed from a page of rides.
 */
export function ClubAnalyticsView({ clubId }: { clubId: string }) {
  const [period, setPeriod] = useState<AnalyticsPeriod>('30d')
  const club = useGetClubQuery(clubId)
  const report = useGetClubAnalyticsReportQuery({ clubId, period })
  const clubName = club.data?.club.name ?? report.data?.club?.name ?? 'Club'
  const forbidden = describeError(report.error).status === 403

  if (club.isError && isMissingClub(club.error)) {
    return (
      <ClubsPage>
        <ErrorState
          variant="screen"
          title="Club not found"
          description="It may have been deleted, or the link is wrong."
          actions={
            <Button asChild variant="secondary">
              <Link href="/clubs">Back to clubs</Link>
            </Button>
          }
        />
      </ClubsPage>
    )
  }

  return (
    <ClubsPage>
      <PageHeader
        back={{ href: `/clubs/${clubId}`, label: clubName }}
        title="Analytics"
        actions={
          <Tabs
            value={period}
            onValueChange={(v) => setPeriod(v as AnalyticsPeriod)}
            className="w-full sm:w-auto"
          >
            {/* Five periods: equal shares of a phone's width, natural width from sm up. */}
            <TabsList variant="segmented" aria-label="Period" className="w-full sm:w-fit">
              {ANALYTICS_PERIODS.map((p) => (
                <TabsTrigger
                  key={p}
                  value={p}
                  className="group-data-[variant=default]/tabs-list:px-1 sm:group-data-[variant=default]/tabs-list:px-4"
                >
                  {PERIOD_COPY[p].short}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        }
      />

      {report.isLoading ? (
        <ReportSkeleton />
      ) : report.isError || !report.data ? (
        forbidden ? (
          <ErrorState
            variant="panel"
            title="You can't see this club's analytics"
            description="Analytics need the view analytics permission in this club. Ask the founder or an admin."
            actions={
              <Button asChild variant="secondary">
                <Link href={`/clubs/${clubId}`}>View club</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState
            what="load analytics"
            error={report.error}
            onRetry={report.refetch}
            retrying={report.isFetching}
          />
        )
      ) : (
        <div
          aria-busy={report.isFetching}
          className={report.isFetching ? 'opacity-70 transition-opacity' : undefined}
        >
          <Report report={report.data} period={period} />
        </div>
      )}
    </ClubsPage>
  )
}
