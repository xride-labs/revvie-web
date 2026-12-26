'use client'

import { useId } from 'react'

import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import { Switch } from '@/components/ui/switch'
import { useUpdateAccountPreferencesMutation } from '@/features/account/api'
import type { PreferencePatch } from '@/features/account/schemas'
import { cn } from '@/lib/utils'

/** One settings group: a card with a title and hairline-separated rows (no nested borders). */
export function SettingsGroup({
  title,
  description,
  children,
  className,
}: {
  title: string
  description?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <Card padding="none" className={cn('overflow-hidden', className)}>
      <CardHeader className="px-4 pt-4 sm:px-5">
        <CardTitle className="type-headline">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <div className="mt-1 divide-y divide-hairline border-t border-hairline">{children}</div>
    </Card>
  )
}

export function SwitchRow({
  label,
  description,
  checked,
  disabled,
  onCheckedChange,
}: {
  label: string
  description?: string
  checked: boolean
  disabled?: boolean
  onCheckedChange: (value: boolean) => void
}) {
  const id = useId()
  return (
    <div
      className={cn(
        'flex min-h-14 items-center justify-between gap-4 px-4 py-3 sm:px-5',
        disabled && 'opacity-60',
      )}
    >
      <div className="min-w-0">
        <label htmlFor={id} className="type-title-sm text-text-primary">
          {label}
        </label>
        {description && (
          <p id={`${id}-d`} className="type-caption text-text-secondary">
            {description}
          </p>
        )}
      </div>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        aria-describedby={description ? `${id}-d` : undefined}
      />
    </div>
  )
}

export function SelectRow<V extends string>({
  label,
  description,
  value,
  options,
  onValueChange,
}: {
  label: string
  description?: string
  value: V
  options: readonly { value: V; label: string }[]
  onValueChange: (value: V) => void
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="min-w-0">
        <label htmlFor={id} className="type-title-sm text-text-primary">
          {label}
        </label>
        {description && (
          <p id={`${id}-d`} className="type-caption text-text-secondary">
            {description}
          </p>
        )}
      </div>
      <Select value={value} onValueChange={(v) => onValueChange(v as V)}>
        <SelectTrigger
          id={id}
          className="w-full sm:w-52"
          aria-describedby={description ? `${id}-d` : undefined}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export function RowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <Card padding="none" aria-busy="true" aria-label="Loading settings">
      <div className="p-4 sm:px-5">
        <Skeleton className="h-6 w-40 rounded-[8px]" />
      </div>
      <div className="divide-y divide-hairline border-t border-hairline">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5">
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-44 rounded-[8px]" />
              <Skeleton className="h-3 w-64 max-w-full rounded-xs" />
            </div>
            <Skeleton className="h-7 w-12 rounded-full" />
          </div>
        ))}
      </div>
    </Card>
  )
}

/**
 * Saves a preference patch (optimistic in the cache, rolled back on failure) and tells the user
 * when a save fails. Every row that calls this writes through `PATCH /account/preferences`.
 */
export function usePreferenceSaver() {
  const [update] = useUpdateAccountPreferencesMutation()
  return (patch: PreferencePatch, what: string) => {
    update(patch)
      .unwrap()
      .catch(() =>
        toast.error(`Couldn't save ${what}`, {
          description: 'Your previous setting is back. Check your connection and try again.',
        }),
      )
  }
}
