'use client'

import { ArrowClockwiseIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export const REFRESH_OPTIONS = [
  { value: 0, label: 'Auto-refresh off' },
  { value: 15, label: 'Every 15 seconds' },
  { value: 30, label: 'Every 30 seconds' },
  { value: 60, label: 'Every minute' },
] as const

/**
 * Auto-refresh interval + a manual refresh. Polling pauses while the browser tab is hidden
 * (RTK `skipPollingIfUnfocused`), so an open console doesn't keep loading the API.
 */
export function RefreshControls({
  seconds,
  onSecondsChange,
  onRefresh,
  refreshing,
  updatedAt,
}: {
  seconds: number
  onSecondsChange: (seconds: number) => void
  onRefresh: () => void
  refreshing: boolean
  updatedAt?: string | null
}) {
  const updated = updatedAt ? new Date(updatedAt) : null
  return (
    <div className="flex flex-wrap items-center gap-2">
      {updated && !Number.isNaN(updated.getTime()) && (
        <p className="w-full type-caption text-text-muted sm:w-auto" aria-live="polite">
          Updated{' '}
          <time dateTime={updated.toISOString()}>
            {updated.toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </time>
        </p>
      )}
      <Select value={String(seconds)} onValueChange={(v) => onSecondsChange(Number(v))}>
        <SelectTrigger size="sm" aria-label="Auto-refresh" className="min-w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {REFRESH_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={String(o.value)}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="secondary"
        size="sm"
        onClick={onRefresh}
        loading={refreshing}
        loadingText="Refreshing"
      >
        <ArrowClockwiseIcon size={18} aria-hidden />
        Refresh
      </Button>
    </div>
  )
}
