'use client'

import * as React from 'react'
import { CheckIcon, PlusIcon, XIcon } from '@phosphor-icons/react'

import { SearchInput } from '@/components/patterns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { initials } from '@/shared/lib/initials'
import { cn } from '@/lib/utils'

import { useRiderPickerSearchQuery, type PickerRider } from './api'

/**
 * Search riders by name or username and pick one or more. Used for ride invites and expense
 * splits. Selected riders render as a hairline list with a remove button, results below.
 */
export function RiderPicker({
  selected,
  onChange,
  excludeIds = [],
  max,
  label = 'Find riders',
  className,
}: {
  selected: PickerRider[]
  onChange: (next: PickerRider[]) => void
  /** Riders who cannot be picked (already on the ride, yourself...). */
  excludeIds?: string[]
  max?: number
  label?: string
  className?: string
}) {
  const [search, setSearch] = React.useState('')
  const term = search.trim()
  const { data, isFetching, isError } = useRiderPickerSearchQuery(
    { search: term },
    { skip: term.length < 2 },
  )
  const selectedIds = new Set(selected.map((r) => r.id))
  const excluded = new Set(excludeIds)
  const results = (data?.items ?? []).filter((r) => !excluded.has(r.id))
  const full = max !== undefined && selected.length >= max

  const toggle = (rider: PickerRider) => {
    if (selectedIds.has(rider.id)) onChange(selected.filter((r) => r.id !== rider.id))
    else if (!full) onChange([...selected, rider])
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {selected.length > 0 && (
        <ul aria-label="Selected riders" className="divide-y divide-hairline rounded-sm bg-elevated">
          {selected.map((r) => (
            <li key={r.id} className="flex min-h-12 items-center gap-3 py-1 pr-1 pl-3">
              <RiderAvatar rider={r} />
              <RiderName rider={r} />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-text-secondary"
                onClick={() => toggle(r)}
                aria-label={`Remove ${r.name ?? r.username ?? 'rider'}`}
              >
                <XIcon />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <SearchInput
        value={search}
        onValueChange={setSearch}
        debounceMs={300}
        placeholder="Name or username"
        aria-label={label}
      />

      {term.length >= 2 && (
        <div aria-live="polite">
          {isError ? (
            <p className="type-caption text-error-text">Couldn&apos;t search riders. Try again.</p>
          ) : isFetching && results.length === 0 ? (
            <p className="type-caption text-text-muted">Searching…</p>
          ) : results.length === 0 ? (
            <p className="type-caption text-text-muted">
              No riders match &ldquo;{term}&rdquo;. Riders who hide their profile do not show up.
            </p>
          ) : (
            <ul aria-label="Search results" className="divide-y divide-hairline">
              {results.map((r) => {
                const isSelected = selectedIds.has(r.id)
                return (
                  <li key={r.id} className="flex min-h-12 items-center gap-3 py-1">
                    <RiderAvatar rider={r} />
                    <RiderName rider={r} />
                    <Button
                      type="button"
                      size="xs"
                      variant={isSelected ? 'secondary' : 'outline'}
                      aria-pressed={isSelected}
                      disabled={!isSelected && full}
                      onClick={() => toggle(r)}
                    >
                      {isSelected ? <CheckIcon aria-hidden /> : <PlusIcon aria-hidden />}
                      {isSelected ? 'Added' : 'Add'}
                      <span className="sr-only"> {r.name ?? r.username}</span>
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
      {full && (
        <p className="type-caption text-text-muted">You can add up to {max} riders at a time.</p>
      )}
    </div>
  )
}

function RiderAvatar({ rider }: { rider: PickerRider }) {
  return (
    <Avatar className="size-8 shrink-0">
      {rider.avatar && <AvatarImage src={rider.avatar} alt="" />}
      <AvatarFallback>{initials(rider.name ?? rider.username)}</AvatarFallback>
    </Avatar>
  )
}

function RiderName({ rider }: { rider: PickerRider }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="type-body-dense truncate text-text-primary">
        {rider.name ?? rider.username ?? 'Rider'}
      </p>
      {rider.username && (
        <p className="type-caption truncate text-text-muted">@{rider.username}</p>
      )}
    </div>
  )
}
