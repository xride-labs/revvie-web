'use client'

import * as React from 'react'
import { MapPinIcon, MagnifyingGlassIcon, XIcon, ArrowSquareOutIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { fieldBase } from '@/components/ui/field-styles'
import { Label } from '@/components/ui/label'
import { FieldMessage } from '@/components/ui/form-field'
import { cn } from '@/lib/utils'

import { useRoutePlacesSearchQuery } from './api'
import { describePlace, type PlaceValue } from './schemas'

/**
 * Place search field backed by the Revvie geo proxy (`GET /api/geo/search`). Accessible
 * combobox: arrow keys move through results, Enter picks, Escape closes.
 *
 * Once a place is picked it shows as a read-only row with "View on map" (Google Maps) and a
 * clear button. No embedded third-party map tiles.
 */
export interface PlaceFieldProps {
  label: string
  value: PlaceValue | null
  onChange: (value: PlaceValue | null) => void
  placeholder?: string
  hint?: React.ReactNode
  error?: React.ReactNode
  optional?: boolean
  /** Bias search results near this point. */
  near?: PlaceValue | null
  id?: string
  className?: string
}

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = React.useState(value)
  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return debounced
}

export function PlaceField({
  label,
  value,
  onChange,
  placeholder = 'Search for a place',
  hint,
  error,
  optional,
  near,
  id,
  className,
}: PlaceFieldProps) {
  const autoId = React.useId()
  const inputId = id ?? autoId
  const listId = `${inputId}-results`
  const messageId = `${inputId}-message`

  const [query, setQuery] = React.useState('')
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState(-1)
  const containerRef = React.useRef<HTMLDivElement>(null)

  const term = useDebounced(query.trim(), 350)
  const enabled = term.length >= 2
  const { data, isFetching, isError } = useRoutePlacesSearchQuery(
    { q: term, lat: near?.lat, lng: near?.lng },
    { skip: !enabled },
  )
  const results = React.useMemo(
    () => (data && !data.superseded ? data.features.map(describePlace) : []),
    [data],
  )

  React.useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  const pick = (index: number) => {
    const hit = results[index]
    if (!hit) return
    onChange(hit.value)
    setQuery('')
    setOpen(false)
    setActive(-1)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(results.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter') {
      if (open && active >= 0) {
        e.preventDefault()
        pick(active)
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const message = error ?? hint
  // Google Maps URLs API (no key). Kept inline: features may not import other features.
  const mapUrl = value
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${value.lat},${value.lng}`)}`
    : null
  const showList = open && enabled

  return (
    <div ref={containerRef} className={cn('flex flex-col gap-[7px]', className)}>
      <Label htmlFor={inputId}>
        {label}
        {optional && <span className="font-sans font-normal text-text-muted">(optional)</span>}
      </Label>

      {value ? (
        <div
          className={cn(
            'flex min-h-12 items-center gap-3 rounded-sm border border-border bg-elevated py-1.5 pr-1.5 pl-3.5',
            error && 'border-error',
          )}
        >
          <MapPinIcon className="size-[18px] shrink-0 text-text-secondary" aria-hidden />
          <div className="min-w-0 flex-1">
            <p id={inputId} className="type-body-dense truncate text-text-primary">
              {value.name}
            </p>
            <p className="type-caption tabular-nums text-text-muted">
              {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
            </p>
          </div>
          {mapUrl && (
            <Button asChild variant="ghost" size="xs" className="shrink-0">
              <a href={mapUrl} target="_blank" rel="noopener noreferrer">
                View on map
                <ArrowSquareOutIcon aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="shrink-0 text-text-secondary"
            onClick={() => onChange(null)}
            aria-label={`Clear ${label.toLowerCase()}`}
          >
            <XIcon />
          </Button>
        </div>
      ) : (
        <div className="relative">
          <MagnifyingGlassIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-text-muted"
          />
          <input
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={message ? messageId : undefined}
            autoComplete="off"
            placeholder={placeholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setOpen(true)
              setActive(-1)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            className={cn(fieldBase, 'min-h-12 py-2.5 pl-10')}
          />
          {showList && (
            <div
              className="absolute z-50 mt-1 w-full overflow-hidden rounded-lg border border-border bg-surface p-1 shadow-lg"
              aria-live="polite"
            >
              {isFetching && results.length === 0 ? (
                <p className="px-3 py-3 type-body-dense text-text-secondary">Searching…</p>
              ) : isError ? (
                <p className="px-3 py-3 type-body-dense text-text-secondary">
                  Place search is unavailable right now. Try again in a moment.
                </p>
              ) : results.length === 0 ? (
                <p className="px-3 py-3 type-body-dense text-text-secondary">
                  No places match &ldquo;{term}&rdquo;.
                </p>
              ) : (
                <ul id={listId} role="listbox" aria-label={`${label} results`}>
                  {results.map((r, i) => (
                    <li
                      key={`${r.value.lat},${r.value.lng},${i}`}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={i === active}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => pick(i)}
                      onMouseEnter={() => setActive(i)}
                      className={cn(
                        'flex min-h-11 cursor-pointer items-start gap-3 rounded-sm px-3 py-2.5',
                        i === active && 'bg-elevated',
                      )}
                    >
                      <MapPinIcon className="mt-0.5 size-4 shrink-0 text-text-muted" aria-hidden />
                      <div className="min-w-0">
                        <p className="type-body-dense truncate text-text-primary">{r.primary}</p>
                        {r.secondary && (
                          <p className="type-caption truncate text-text-secondary">{r.secondary}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {message && (
        <FieldMessage id={messageId} error={!!error}>
          {message}
        </FieldMessage>
      )}
    </div>
  )
}
