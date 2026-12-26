'use client'

import * as React from 'react'

import { cn } from '@/lib/utils'

/**
 * Recharts theme (01 §4.12 as corrected by 05 §2). Pass these CSS vars straight to recharts
 * props (fill/stroke accept var(...)). Colours follow the active scheme automatically.
 *
 * - Non-semantic series: CHART_SERIES in order (accent red, primary ink, secondary ink). Only
 *   three colours clear 3:1 against the card in every scheme, so a categorical chart shows at
 *   most three series; fold anything past that into an "Other" bucket. A single series uses
 *   only CHART_SERIES[0].
 * - Semantic series: CHART_SEMANTIC (live / info / warning / error) only when the colour means
 *   that state, e.g. HTTP 2xx/3xx/4xx/5xx or ride status.
 * - Horizontal dashed grid only, no axis lines, 12px muted tabular axis labels.
 * - Never show sample or synthesised data: render EmptyState when the API has no series.
 *
 *   <BarChart data={rows}>
 *     <CartesianGrid {...chartGridProps} />
 *     <XAxis dataKey="day" {...chartAxisProps} />
 *     <YAxis {...chartAxisProps} />
 *     <Tooltip {...chartTooltipProps} />
 *     <Bar dataKey="rides" fill={CHART_SERIES[0]} radius={chartBarRadius} />
 *   </BarChart>
 */
export const CHART_SERIES = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
] as const

export const CHART_SEMANTIC = {
  live: 'var(--chart-live)',
  success: 'var(--chart-live)',
  info: 'var(--chart-info)',
  warning: 'var(--chart-warning)',
  error: 'var(--chart-error)',
  neutral: 'var(--chart-3)',
} as const

/** Ride status → semantic colour (01 §4.12). */
export const RIDE_STATUS_CHART_COLOR: Record<string, string> = {
  IN_PROGRESS: CHART_SEMANTIC.live,
  ACTIVE: CHART_SEMANTIC.live,
  PLANNED: CHART_SEMANTIC.info,
  UPCOMING: CHART_SEMANTIC.info,
  SCHEDULED: CHART_SEMANTIC.info,
  COMPLETED: CHART_SEMANTIC.neutral,
  CANCELLED: CHART_SEMANTIC.error,
}

export const chartGridProps = {
  stroke: 'var(--chart-grid)',
  strokeDasharray: '3 4',
  vertical: false,
} as const

export const chartAxisProps = {
  stroke: 'var(--chart-axis)',
  tick: { fill: 'var(--chart-axis)', fontSize: 12, fontFamily: 'var(--font-sans)' },
  tickLine: false,
  axisLine: false,
} as const

export const chartBarRadius: [number, number, number, number] = [2, 2, 0, 0]

export const chartLineProps = {
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

/** Pie/donut slice separator. */
export const chartPieProps = { stroke: 'var(--rv-surface)', strokeWidth: 1.5 } as const

interface TooltipPayloadItem {
  name?: string | number
  value?: number | string
  color?: string
  dataKey?: string | number
}

/** Tooltip body styled per spec. Use via `content={<ChartTooltip />}` or chartTooltipProps. */
export function ChartTooltip({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: React.ReactNode
  formatter?: (value: number | string, name?: string | number) => React.ReactNode
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-sm border border-border bg-surface px-3 py-2 shadow-lg">
      {label !== undefined && label !== '' && (
        <p className="mb-1 type-caption text-text-secondary">{label}</p>
      )}
      <ul className="flex flex-col gap-0.5">
        {payload.map((p, i) => (
          <li key={`${p.dataKey ?? i}`} className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-2.5 rounded-[2px]"
              style={{ background: p.color }}
            />
            <span className="type-caption text-text-secondary">{p.name}</span>
            <span className="ml-auto type-metric-sm text-text-primary">
              {formatter && p.value !== undefined
                ? formatter(p.value, p.name)
                : p.value?.toLocaleString?.('en-IN')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export const chartTooltipProps = {
  content: <ChartTooltip />,
  cursor: { fill: 'var(--rv-hairline)' },
} as const

/** Legend row: 10x10 radius-2 swatches + caption text. */
export function ChartLegend({
  items,
  className,
}: {
  items: { label: React.ReactNode; color: string }[]
  className?: string
}) {
  return (
    <ul className={cn('flex flex-wrap gap-x-4 gap-y-1', className)}>
      {items.map((it, i) => (
        <li
          key={i}
          className="flex items-center gap-1.5 type-caption text-text-secondary"
        >
          <span
            aria-hidden
            className="size-2.5 rounded-[2px]"
            style={{ background: it.color }}
          />
          {it.label}
        </li>
      ))}
    </ul>
  )
}
