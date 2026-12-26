'use client'

import { useEffect, useRef, useState } from 'react'
import { DownloadSimpleIcon } from '@phosphor-icons/react'

import { Button, type ButtonProps } from '@/components/ui/button'
import { toast } from '@/components/ui/sonner'
import { describeError } from '@/components/patterns'
import {
  EXPORT_MAX_ROWS,
  collectAllPages,
  downloadCsv,
  exportFilename,
  toCsv,
  type CsvColumn,
  type PageResult,
} from '@/features/admin/csv-export'

/**
 * "Export CSV" for an admin list: pages through the real list endpoint with the current
 * filters (100 rows per request) and downloads every matching row, not just the screen.
 *
 *   <ExportCsvButton what="users" columns={USER_CSV_COLUMNS}
 *     fetchPage={(page) => trigger({ ...filters, page, limit: 100 }).unwrap()} />
 */
export function ExportCsvButton<T>({
  what,
  columns,
  fetchPage,
  disabled,
  ...buttonProps
}: {
  /** Used in the filename and messages: "users" → revvie-users-2026-12-25.csv */
  what: string
  columns: readonly CsvColumn<T>[]
  fetchPage: (page: number) => Promise<PageResult<T>>
} & Omit<ButtonProps, 'onClick' | 'children'>) {
  const [progress, setProgress] = useState<{ loaded: number; total: number } | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => () => abortRef.current?.abort(), [])

  const run = async () => {
    const controller = new AbortController()
    abortRef.current = controller
    setProgress({ loaded: 0, total: 0 })
    try {
      const { rows, total, truncated } = await collectAllPages(fetchPage, {
        signal: controller.signal,
        onProgress: (loaded, t) => setProgress({ loaded, total: t }),
      })
      if (rows.length === 0) {
        toast('Nothing to export', { description: `No ${what} match the current filters.` })
        return
      }
      downloadCsv(exportFilename(what), toCsv(rows, columns))
      if (truncated) {
        toast.warning(`Exported the first ${EXPORT_MAX_ROWS.toLocaleString('en-IN')} ${what}`, {
          description: `${total.toLocaleString('en-IN')} match. Narrow the filters to export the rest.`,
        })
      } else {
        toast.success(`Exported ${rows.length.toLocaleString('en-IN')} ${what}`)
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return
      toast.error(`Couldn’t export ${what}`, {
        description: describeError(err).message ?? 'Try again in a moment.',
      })
    } finally {
      abortRef.current = null
      setProgress(null)
    }
  }

  const busy = progress !== null
  return (
    <Button
      variant="secondary"
      {...buttonProps}
      onClick={() => void run()}
      disabled={disabled || busy}
      loading={busy}
      loadingText={
        progress && progress.total > 0
          ? `Exporting ${progress.loaded.toLocaleString('en-IN')} of ${progress.total.toLocaleString('en-IN')}`
          : 'Exporting'
      }
    >
      <DownloadSimpleIcon size={18} aria-hidden />
      Export CSV
    </Button>
  )
}
