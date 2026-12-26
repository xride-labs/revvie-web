'use client'

import * as React from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import {
  CHART_SERIES,
  ChartLegend,
  ChartTooltip,
  chartAxisProps,
  chartBarRadius,
  chartGridProps,
  chartLineProps,
  chartPieProps,
} from '@/components/patterns/chart-theme'
import { asNumber, asText } from './values'

export type ChartKind = 'bar' | 'line' | 'area' | 'pie'

export interface ChartSeries {
  name: string
  values: number[]
}

const MAX_LABELS = 24
/** One colour per series, and only CHART_SERIES clears 3:1 on the card, so cap at its length. */
const MAX_SERIES = CHART_SERIES.length
/** Same limit for pie slices: past three, keep the two largest and fold the rest into "Other". */
const PIE_MAX = CHART_SERIES.length

/** Clean, bounded chart input: labels clipped, every series padded/trimmed to one value per label. */
export function shapeChart(
  labels: unknown[],
  series: Array<{ name: unknown; values: unknown }>,
) {
  const L = labels.slice(0, MAX_LABELS).map((l) => asText(l, 24))
  const S = series.slice(0, MAX_SERIES).map((s, i) => ({
    name: asText(s.name, 30) || `Series ${i + 1}`,
    values: L.map((_, k) =>
      asNumber(Array.isArray(s.values) ? s.values[k] : undefined, 0),
    ),
  }))
  return { labels: L, series: S }
}

export function pieSlices(labels: string[], values: number[]) {
  const rows = labels
    .map((label, i) => ({ label, value: Math.max(0, values[i] ?? 0) }))
    .filter((r) => r.value > 0)
  if (rows.length <= PIE_MAX) return rows
  const sorted = [...rows].sort((a, b) => b.value - a.value)
  const top = sorted.slice(0, PIE_MAX - 1)
  const other = sorted.slice(PIE_MAX - 1).reduce((a, r) => a + r.value, 0)
  return other > 0 ? [...top, { label: 'Other', value: other }] : top
}

const fmt = (v: number | string, unit?: string) => {
  const n = typeof v === 'number' ? v.toLocaleString('en-IN') : v
  return unit ? `${n} ${unit}` : n
}

/**
 * Chart block for chat answers (A2UI `Chart`). Recharts with the shared chart theme: red first,
 * then graphite steps; horizontal dashed grid; no axis lines. The SVG is hidden from screen
 * readers and the same numbers are given as a visually hidden table.
 */
export function ChartBlock({
  kind,
  title,
  unit,
  labels: rawLabels,
  series: rawSeries,
}: {
  kind: ChartKind
  title?: string
  unit?: string
  labels: unknown[]
  series: Array<{ name: unknown; values: unknown }>
}) {
  const { labels, series } = shapeChart(rawLabels, rawSeries)
  if (!labels.length || !series.length) {
    return (
      <div className="flex flex-col gap-1">
        {title && <p className="type-title-sm text-text-primary">{title}</p>}
        <p className="type-caption text-text-muted">No data to chart.</p>
      </div>
    )
  }

  const rows = labels.map((label, i) => {
    const row: Record<string, string | number> = { label }
    series.forEach((s, k) => {
      row[`s${k}`] = s.values[i] ?? 0
    })
    return row
  })
  const slices = kind === 'pie' ? pieSlices(labels, series[0]!.values) : []
  const tooltip = (
    <Tooltip
      content={<ChartTooltip formatter={(v) => fmt(v, unit)} />}
      cursor={{ fill: 'var(--rv-hairline)' }}
    />
  )

  let chart: React.ReactElement
  if (kind === 'pie') {
    chart = (
      <PieChart>
        <Pie
          data={slices}
          dataKey="value"
          nameKey="label"
          innerRadius="55%"
          outerRadius="85%"
          isAnimationActive={false}
          {...chartPieProps}
        >
          {slices.map((s, i) => (
            <Cell key={s.label} fill={CHART_SERIES[i]} />
          ))}
        </Pie>
        {tooltip}
      </PieChart>
    )
  } else {
    const axes = (
      <>
        <CartesianGrid {...chartGridProps} />
        <XAxis
          dataKey="label"
          {...chartAxisProps}
          interval="preserveStartEnd"
          minTickGap={8}
        />
        <YAxis
          {...chartAxisProps}
          width={44}
          tickFormatter={(v: number) => v.toLocaleString('en-IN')}
        />
        {tooltip}
      </>
    )
    const dots = labels.length <= 12 ? { r: 2.5 } : false
    chart =
      kind === 'bar' ? (
        <BarChart data={rows} barCategoryGap="20%" barGap={1}>
          {axes}
          {series.map((s, k) => (
            <Bar
              key={k}
              dataKey={`s${k}`}
              name={s.name}
              fill={CHART_SERIES[k]}
              radius={chartBarRadius}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      ) : kind === 'area' ? (
        <AreaChart data={rows}>
          {axes}
          {series.map((s, k) => (
            <Area
              key={k}
              type="monotone"
              dataKey={`s${k}`}
              name={s.name}
              stroke={CHART_SERIES[k]}
              fill={CHART_SERIES[k]}
              fillOpacity={0.16}
              dot={dots}
              isAnimationActive={false}
              {...chartLineProps}
            />
          ))}
        </AreaChart>
      ) : (
        <LineChart data={rows}>
          {axes}
          {series.map((s, k) => (
            <Line
              key={k}
              type="monotone"
              dataKey={`s${k}`}
              name={s.name}
              stroke={CHART_SERIES[k]}
              dot={dots}
              isAnimationActive={false}
              {...chartLineProps}
            />
          ))}
        </LineChart>
      )
  }

  const legend =
    kind === 'pie'
      ? slices.map((s, i) => ({
          label: `${s.label} · ${fmt(s.value, unit)}`,
          color: CHART_SERIES[i],
        }))
      : series.length > 1
        ? series.map((s, k) => ({ label: s.name, color: CHART_SERIES[k] }))
        : []

  return (
    <figure className="flex min-w-0 flex-col gap-2">
      {(title || unit) && (
        <figcaption className="flex items-baseline justify-between gap-3">
          {title && <span className="type-title-sm text-text-primary">{title}</span>}
          {unit && kind !== 'pie' && (
            <span className="type-caption text-text-muted">{unit}</span>
          )}
        </figcaption>
      )}
      <div aria-hidden className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chart}
        </ResponsiveContainer>
      </div>
      {legend.length > 0 && <ChartLegend items={legend} />}
      <table className="sr-only">
        {title && <caption>{title}</caption>}
        <thead>
          <tr>
            <th scope="col">{kind === 'pie' ? 'Slice' : 'Label'}</th>
            {kind === 'pie' ? (
              <th scope="col">{series[0]!.name}</th>
            ) : (
              series.map((s, k) => (
                <th key={k} scope="col">
                  {s.name}
                </th>
              ))
            )}
          </tr>
        </thead>
        <tbody>
          {kind === 'pie'
            ? slices.map((s) => (
                <tr key={s.label}>
                  <th scope="row">{s.label}</th>
                  <td>{fmt(s.value, unit)}</td>
                </tr>
              ))
            : labels.map((l, i) => (
                <tr key={`${l}-${i}`}>
                  <th scope="row">{l}</th>
                  {series.map((s, k) => (
                    <td key={k}>{fmt(s.values[i] ?? 0, unit)}</td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
    </figure>
  )
}
