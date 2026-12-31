'use client'

import { useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRightIcon, CaretRightIcon } from '@phosphor-icons/react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardHeader } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  CHART_SERIES,
  ChartLegend,
  EmptyState,
  ErrorState,
  PageHeader,
  StatStrip,
  chartAxisProps,
  chartBarRadius,
  chartGridProps,
  chartTooltipProps,
} from '@/components/patterns'
import { RIDE_STATUS_CHART_COLOR } from '@/components/patterns/chart-theme'
import type { AdminWeeklyActivity } from '@/entities/admin/model'
import { roleLabel } from '@/features/admin/access'

import type { DashboardData, Loaded } from '../_lib/dashboard-data'

const fmt = (n: number) => n.toLocaleString('en-IN')
const dateFmt = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
// The API's days are UTC days, so they are written out as such.
const dayFmt = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

/**
 * Admin overview. Every number is an API total (see _lib/dashboard-data.ts); a card whose
 * endpoint failed shows its own error with Try again, the rest of the page keeps working.
 */
export function AdminDashboardView({
  data,
  range,
}: {
  data: DashboardData
  range: '7' | '30'
}) {
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()
  const retry = () => startRefresh(() => router.refresh())

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Dashboard"
        description={
          data.isSuperAdmin
            ? 'Platform totals and the queues waiting on the team.'
            : 'Totals from the admin lists and the queues waiting on the team. Platform stats are visible to super admins only.'
        }
      />

      <Totals totals={data.totals} retry={retry} retrying={refreshing} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <ActivityCard
          activity={data.activity}
          range={range}
          retry={retry}
          retrying={refreshing}
          className="lg:col-span-2"
        />
        <QueuesCard data={data} retry={retry} retrying={refreshing} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <RecentUsersCard users={data.recentUsers} retry={retry} retrying={refreshing} />
        <PendingReportsCard
          reports={data.pendingReports}
          retry={retry}
          retrying={refreshing}
        />
      </div>

      {data.breakdown && (
        <BreakdownCards breakdown={data.breakdown} retry={retry} retrying={refreshing} />
      )}
    </div>
  )
}

type RetryProps = { retry: () => void; retrying: boolean }

function Totals({
  totals,
  retry,
  retrying,
}: { totals: DashboardData['totals'] } & RetryProps) {
  if (!totals.ok) {
    return (
      <ErrorState
        what="load platform totals"
        error={totals.error}
        onRetry={retry}
        retrying={retrying}
      />
    )
  }
  const t = totals.data
  const note = (value: number | null, text: (v: number) => string) =>
    value === null ? undefined : text(value)
  return (
    <section aria-label="Platform totals">
      <StatStrip
        items={[
          {
            key: 'users',
            label: 'Users',
            value: t.users,
            qualifier: note(
              t.newUsersLast7Days,
              (v) => `${fmt(v)} joined in the last 7 days`,
            ),
          },
          {
            key: 'clubs',
            label: 'Clubs',
            value: t.clubs,
            qualifier: note(t.verifiedClubs, (v) => `${fmt(v)} verified`),
          },
          {
            key: 'rides',
            label: 'Rides',
            value: t.rides,
            qualifier: note(t.activeRides, (v) => `${fmt(v)} in progress now`),
          },
          { key: 'listings', label: 'Marketplace listings', value: t.listings },
        ]}
      />
    </section>
  )
}

function SectionTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="type-section text-text-primary">
      {children}
    </h2>
  )
}

function ActivityCard({
  activity,
  range,
  retry,
  retrying,
  className,
}: {
  activity: Loaded<AdminWeeklyActivity>
  range: '7' | '30'
  className?: string
} & RetryProps) {
  const router = useRouter()
  // A week reads by weekday; over a month every weekday repeats, so bars carry the date.
  const rows = (activity.ok ? activity.data.activity : []).map((d) => ({
    ...d,
    tick: range === '7' ? d.label : dayFmt.format(new Date(d.date)),
  }))
  const sums = rows.reduce(
    (acc, d) => ({
      users: acc.users + d.usersRegistered,
      rides: acc.rides + d.ridesCreated,
      clubs: acc.clubs + d.clubsCreated,
      listings: acc.listings + d.listingsCreated,
      reports: acc.reports + d.reportsCreated,
    }),
    { users: 0, rides: 0, clubs: 0, listings: 0, reports: 0 },
  )
  const hasAny = Object.values(sums).some((v) => v > 0)

  return (
    <Card className={className} role="region" aria-labelledby="activity-title">
      <CardHeader>
        <SectionTitle id="activity-title">Activity</SectionTitle>
        <p className="type-caption text-text-muted">
          New records per day, last {range} days
        </p>
        <CardAction>
          <Tabs value={range} onValueChange={(v) => router.push(`/admin?range=${v}`)}>
            <TabsList variant="segmented" aria-label="Activity range">
              <TabsTrigger value="7">7 days</TabsTrigger>
              <TabsTrigger value="30">30 days</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardAction>
      </CardHeader>
      {!activity.ok ? (
        <ErrorState
          variant="inline"
          what="load activity"
          error={activity.error}
          onRetry={retry}
          retrying={retrying}
        />
      ) : !hasAny ? (
        <EmptyState
          bare
          title="No activity in this range"
          description="Nothing was created in the selected days."
        />
      ) : (
        <>
          <ChartLegend
            items={[
              { label: 'New users', color: CHART_SERIES[0] },
              { label: 'New rides', color: CHART_SERIES[1] },
            ]}
          />
          <div
            className="h-64"
            role="img"
            aria-label={`Bar chart: ${fmt(sums.users)} new users and ${fmt(sums.rides)} new rides over the last ${range} days`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} barGap={1} margin={{ left: -16, right: 4, top: 4 }}>
                <CartesianGrid {...chartGridProps} />
                <XAxis dataKey="tick" {...chartAxisProps} minTickGap={16} />
                <YAxis allowDecimals={false} {...chartAxisProps} />
                <Tooltip {...chartTooltipProps} />
                <Bar
                  dataKey="usersRegistered"
                  name="New users"
                  fill={CHART_SERIES[0]}
                  radius={chartBarRadius}
                />
                <Bar
                  dataKey="ridesCreated"
                  name="New rides"
                  fill={CHART_SERIES[1]}
                  radius={chartBarRadius}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 border-t border-hairline pt-3 sm:grid-cols-5">
            {(
              [
                ['Users', sums.users],
                ['Rides', sums.rides],
                ['Clubs', sums.clubs],
                ['Listings', sums.listings],
                ['Reports', sums.reports],
              ] as const
            ).map(([label, value]) => (
              <div
                key={label}
                className="flex items-baseline justify-between gap-2 py-1 sm:flex-col sm:items-start"
              >
                <dt className="type-label text-text-muted">{label}</dt>
                <dd className="type-metric-sm text-text-primary">{fmt(value)}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </Card>
  )
}

function QueueRow({
  href,
  label,
  count,
  capped,
  hint,
}: {
  href: string
  label: string
  count: number | null
  capped?: boolean
  hint?: string
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex min-h-12 items-center gap-3 rounded-sm px-2 transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:outline-brand-primary"
      >
        <span className="min-w-0 flex-1">
          <span className="block type-body-dense text-text-primary">{label}</span>
          {hint && <span className="block type-caption text-text-muted">{hint}</span>}
        </span>
        <span className="type-metric-sm text-text-primary">
          {count === null ? '—' : capped && count >= 100 ? '100+' : fmt(count)}
        </span>
        <CaretRightIcon size={16} className="shrink-0 text-text-muted" aria-hidden />
      </Link>
    </li>
  )
}

function QueuesCard({ data, retry, retrying }: { data: DashboardData } & RetryProps) {
  const { approvals, totals, pendingReports } = data
  const reportsTotal = pendingReports.ok ? pendingReports.data.total : null
  const highPriority = totals.ok ? totals.data.highPriorityReports : null
  return (
    <Card role="region" aria-labelledby="queues-title">
      <CardHeader>
        <SectionTitle id="queues-title">Needs review</SectionTitle>
        <p className="type-caption text-text-muted">
          Open items, newest first in each queue
        </p>
      </CardHeader>
      {!approvals.ok && (
        <ErrorState
          variant="banner"
          what="load approvals"
          error={approvals.error}
          onRetry={retry}
          retrying={retrying}
        />
      )}
      <ul className="-mx-2 flex flex-col divide-y divide-hairline">
        {approvals.ok && (
          <>
            <QueueRow
              href="/admin/approvals?tab=clubs"
              label="Clubs to verify"
              count={approvals.data.clubs}
              capped={approvals.data.capped}
            />
            <QueueRow
              href="/admin/approvals?tab=club-requests"
              label="Club join requests"
              count={approvals.data.clubRequests}
              capped={approvals.data.capped}
            />
            <QueueRow
              href="/admin/approvals?tab=ride-requests"
              label="Ride join requests"
              count={approvals.data.rideRequests}
              capped={approvals.data.capped}
            />
          </>
        )}
        <QueueRow
          href="/admin/reports"
          label="Pending reports"
          count={reportsTotal}
          hint={
            highPriority !== null && highPriority > 0
              ? `${fmt(highPriority)} high priority`
              : undefined
          }
        />
      </ul>
      {approvals.ok && approvals.data.capped && (
        <p className="type-caption text-text-muted">
          The approvals API returns at most 100 items per queue.
        </p>
      )}
    </Card>
  )
}

function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Button asChild variant="ghost" size="sm">
      <Link href={href}>
        {children}
        <ArrowRightIcon size={16} aria-hidden />
      </Link>
    </Button>
  )
}

function RecentUsersCard({
  users,
  retry,
  retrying,
}: { users: DashboardData['recentUsers'] } & RetryProps) {
  return (
    <Card role="region" aria-labelledby="recent-users-title">
      <CardHeader>
        <SectionTitle id="recent-users-title">Newest accounts</SectionTitle>
        <CardAction>
          <CardLink href="/admin/users">All users</CardLink>
        </CardAction>
      </CardHeader>
      {!users.ok ? (
        <ErrorState
          variant="inline"
          what="load users"
          error={users.error}
          onRetry={retry}
          retrying={retrying}
        />
      ) : users.data.length === 0 ? (
        <EmptyState bare title="No users yet" />
      ) : (
        <ul className="-mx-2 flex flex-col divide-y divide-hairline">
          {users.data.map((u) => (
            <li key={u.id}>
              <Link
                href={`/admin/users?user=${encodeURIComponent(u.id)}`}
                className="flex min-h-14 items-center gap-3 rounded-sm px-2 py-2 transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:outline-brand-primary"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate type-title-sm text-text-primary">
                    {u.name || 'No name'}
                  </span>
                  <span className="block truncate type-caption text-text-muted">
                    {[u.email, u.roles.map(roleLabel).join(', ')]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <span className="shrink-0 type-caption text-text-secondary tabular-nums">
                  {dateFmt.format(new Date(u.createdAt))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function PendingReportsCard({
  reports,
  retry,
  retrying,
}: { reports: DashboardData['pendingReports'] } & RetryProps) {
  return (
    <Card role="region" aria-labelledby="reports-title">
      <CardHeader>
        <SectionTitle id="reports-title">Latest pending reports</SectionTitle>
        <CardAction>
          <CardLink href="/admin/reports">All reports</CardLink>
        </CardAction>
      </CardHeader>
      {!reports.ok ? (
        <ErrorState
          variant="inline"
          what="load reports"
          error={reports.error}
          onRetry={retry}
          retrying={retrying}
        />
      ) : reports.data.items.length === 0 ? (
        <EmptyState
          bare
          title="No pending reports"
          description="New reports from riders show up here."
        />
      ) : (
        <ul className="flex flex-col divide-y divide-hairline">
          {reports.data.items.map((r) => (
            <li key={r.id} className="flex min-h-14 items-center gap-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate type-title-sm text-text-primary">
                  {r.title}
                </span>
                <span className="block truncate type-caption text-text-muted">
                  {[
                    roleLabel(r.type),
                    r.reportedItem.name,
                    dateFmt.format(new Date(r.createdAt)),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              {r.priority?.toLowerCase() === 'high' && (
                <Badge tone="warning" size="sm">
                  High priority
                </Badge>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function RankedList({
  rows,
  colorFor,
  label,
}: {
  rows: { key: string; label: string; value: number }[]
  colorFor?: (key: string) => string
  label: string
}) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="flex flex-col divide-y divide-hairline" aria-label={label}>
      {rows.map((r) => (
        <li key={r.key} className="flex flex-col gap-1.5 py-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="type-body-dense text-text-primary">{r.label}</span>
            <span className="type-metric-sm text-text-primary">{fmt(r.value)}</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-elevated" aria-hidden>
            <div
              className="h-full rounded-full"
              style={{
                width: `${(r.value / max) * 100}%`,
                background: colorFor?.(r.key) ?? 'var(--rv-brand-primary)',
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

function BreakdownCards({
  breakdown,
  retry,
  retrying,
}: { breakdown: NonNullable<DashboardData['breakdown']> } & RetryProps) {
  if (!breakdown.ok) {
    return (
      <ErrorState
        what="load breakdowns"
        error={breakdown.error}
        onRetry={retry}
        retrying={retrying}
      />
    )
  }
  const toRows = (rec: Record<string, number>, labelOf: (k: string) => string) =>
    Object.entries(rec)
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([key, value]) => ({ key, label: labelOf(key), value }))
  const roles = toRows(breakdown.data.usersByRole, roleLabel)
  const rides = toRows(breakdown.data.ridesByStatus, roleLabel)
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Card role="region" aria-labelledby="roles-breakdown-title">
        <CardHeader>
          <SectionTitle id="roles-breakdown-title">Role assignments</SectionTitle>
          <p className="type-caption text-text-muted">
            A user with two roles counts in both
          </p>
        </CardHeader>
        {roles.length === 0 ? (
          <EmptyState bare title="No role assignments" />
        ) : (
          <RankedList rows={roles} label="Users per role" />
        )}
      </Card>
      <Card role="region" aria-labelledby="rides-breakdown-title">
        <CardHeader>
          <SectionTitle id="rides-breakdown-title">Rides by status</SectionTitle>
          <p className="type-caption text-text-muted">All rides ever created</p>
        </CardHeader>
        {rides.length === 0 ? (
          <EmptyState bare title="No rides yet" />
        ) : (
          <RankedList
            rows={rides}
            label="Rides per status"
            colorFor={(k) => RIDE_STATUS_CHART_COLOR[k] ?? 'var(--chart-3)'}
          />
        )}
      </Card>
    </div>
  )
}
