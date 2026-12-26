/**
 * CSV export for admin lists. Exports the REAL filtered data: it walks the list endpoint page
 * by page (the backend caps `limit` at 100) instead of dumping the rows on screen.
 *
 *   const rows = await collectAllPages((page) => trigger({ ...filters, page, limit: 100 }).unwrap())
 *   downloadCsv('revvie-users.csv', toCsv(rows, USER_CSV_COLUMNS))
 *
 * Reused by the content tracks (clubs, rides, listings): pass their own fetcher + columns.
 */

export interface CsvColumn<T> {
  header: string
  value: (row: T) => string | number | boolean | null | undefined
}

/** Backend `paginationSchema` maximum. */
export const EXPORT_PAGE_SIZE = 100
/** Hard stop so a runaway export can't hammer the API (100 requests). */
export const EXPORT_MAX_ROWS = 10_000

const FORMULA_PREFIX = /^[=+\-@\t\r]/

/**
 * One CSV cell: quoted when needed (RFC 4180) and defused against spreadsheet formula
 * injection (a user-controlled name like `=HYPERLINK(...)` is prefixed with `'`).
 */
export function csvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return ''
  let text = typeof value === 'string' ? value : String(value)
  if (typeof value === 'string' && FORMULA_PREFIX.test(text)) text = `'${text}`
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

export function toCsv<T>(rows: readonly T[], columns: readonly CsvColumn<T>[]): string {
  const lines = [columns.map((c) => csvCell(c.header)).join(',')]
  for (const row of rows) lines.push(columns.map((c) => csvCell(c.value(row))).join(','))
  return lines.join('\r\n') + '\r\n'
}

export interface PageResult<T> {
  items: T[]
  pagination: { page: number; totalPages: number; total: number }
}

export interface CollectOptions {
  maxRows?: number
  onProgress?: (loaded: number, total: number) => void
  signal?: AbortSignal
}

/** Fetches page 1..N sequentially until the API says there are no more pages. */
export async function collectAllPages<T>(
  fetchPage: (page: number) => Promise<PageResult<T>>,
  { maxRows = EXPORT_MAX_ROWS, onProgress, signal }: CollectOptions = {},
): Promise<{ rows: T[]; total: number; truncated: boolean }> {
  const rows: T[] = []
  let page = 1
  let total = 0
  for (;;) {
    if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError')
    const res = await fetchPage(page)
    total = res.pagination.total
    rows.push(...res.items)
    onProgress?.(Math.min(rows.length, total), total)
    if (rows.length >= maxRows) {
      return { rows: rows.slice(0, maxRows), total, truncated: total > maxRows }
    }
    if (res.items.length === 0 || page >= res.pagination.totalPages) break
    page += 1
  }
  return { rows, total, truncated: false }
}

/** Triggers a browser download. UTF-8 BOM so Excel reads names with accents correctly. */
export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

/** "revvie-users-2026-12-25.csv" */
export function exportFilename(what: string, now: Date = new Date()): string {
  return `revvie-${what}-${now.toISOString().slice(0, 10)}.csv`
}
