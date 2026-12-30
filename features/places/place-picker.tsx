'use client'

import * as React from 'react'
import { CrosshairIcon, MagnifyingGlassIcon, MapPinIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { fieldBase } from '@/components/ui/field-styles'
import { FieldMessage } from '@/components/ui/form-field'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import { useLazyPlacesReverseQuery, useLazyPlacesSearchQuery } from './api'
import { roundCoord, type PickedPlace } from './place'

export interface PlacePickerProps {
  label: string
  value: PickedPlace | null
  onChange: (value: PickedPlace | null) => void
  error?: React.ReactNode
  hint?: React.ReactNode
  placeholder?: string
  id?: string
  disabled?: boolean
}

/**
 * Picks a place with coordinates: search by name or use the device's position. Once picked it
 * shows exactly the label other people will see.
 */
export function PlacePicker({
  label,
  value,
  onChange,
  error,
  hint,
  placeholder = 'Search for your area or city',
  id,
  disabled,
}: PlacePickerProps) {
  const autoId = React.useId()
  const inputId = id ?? autoId
  const listId = `${inputId}-results`
  const messageId = `${inputId}-message`

  const [query, setQuery] = React.useState('')
  const [term, setTerm] = React.useState('')
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState(-1)
  const [locating, setLocating] = React.useState(false)
  const [locateProblem, setLocateProblem] = React.useState<string | null>(null)
  const [search, searchState] = useLazyPlacesSearchQuery()
  const [reverse] = useLazyPlacesReverseQuery()
  const debounce = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  // Counts choices, so a slow "use my location" never replaces one made after it.
  const choices = React.useRef(0)
  // Set when the control just used goes away, so focus moves to the one replacing it.
  const followFocus = React.useRef(false)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const changeRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    if (!followFocus.current) return
    followFocus.current = false
    const next = value ? changeRef : inputRef
    next.current?.focus()
  }, [value])

  const typed = query.trim()
  React.useEffect(() => {
    debounce.current = setTimeout(() => {
      setTerm(typed)
      if (typed.length >= 2) void search({ q: typed, final: false })
    }, 350)
    return () => clearTimeout(debounce.current)
  }, [typed, search])

  const current = searchState.originalArgs?.q === typed && term === typed
  const hits = current && !searchState.isFetching ? (searchState.data?.hits ?? []) : []
  // A replaced search answers with nothing, which is not the same as "no such place".
  const failed =
    current &&
    (searchState.isError || (!searchState.isFetching && !!searchState.data?.superseded))
  const showList = open && typed.length >= 2

  const pick = (place: PickedPlace) => {
    choices.current += 1
    onChange(place)
    setQuery('')
    setOpen(false)
    setActive(-1)
    setLocateProblem(null)
  }

  const pickResult = (place: PickedPlace) => {
    followFocus.current = true
    pick(place)
  }

  const searchNow = () => {
    // The as-you-type request still waiting would replace this deliberate one.
    clearTimeout(debounce.current)
    setTerm(typed)
    setOpen(true)
    if (typed.length >= 2) void search({ q: typed, final: true })
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(hits.length - 1, i + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((i) => Math.max(0, i - 1))
    } else if (event.key === 'Enter') {
      // Enter belongs to the search here, never to the form around it.
      event.preventDefault()
      if (showList && hits[active]) pickResult(hits[active].place)
      else searchNow()
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  const locate = () => {
    setLocateProblem(null)
    if (!('geolocation' in navigator)) {
      setLocateProblem(
        "This browser can't share its location. Search for your area instead.",
      )
      return
    }
    setLocating(true)
    const asked = choices.current
    const overtaken = () => choices.current !== asked
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const found = await reverse({
            lat: coords.latitude,
            lng: coords.longitude,
          }).unwrap()
          if (!found) throw new Error('unnamed')
          if (overtaken()) return
          pick({
            ...found.place,
            lat: roundCoord(coords.latitude),
            lng: roundCoord(coords.longitude),
          })
        } catch {
          if (overtaken()) return
          setLocateProblem("Couldn't name that spot. Search for your area instead.")
        } finally {
          setLocating(false)
        }
      },
      (reason) => {
        setLocating(false)
        if (overtaken()) return
        // 1 is "permission denied"; the others are no signal or a timeout.
        setLocateProblem(
          reason?.code === 1
            ? 'Location is blocked. Search for your area instead.'
            : "Couldn't get your location. Search for your area instead.",
        )
      },
      { timeout: 10_000 },
    )
  }

  const message = error ?? locateProblem ?? hint

  return (
    <div
      className="flex flex-col gap-[7px]"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      {/* Once picked there is no field: a label pointing at "Change" would clear it. */}
      <Label htmlFor={value ? undefined : inputId}>{label}</Label>

      {value ? (
        <div
          className={cn(
            'flex min-h-12 items-center gap-3 rounded-sm border border-border bg-elevated py-1 pr-1 pl-3.5',
            error && 'border-error',
          )}
        >
          <MapPinIcon className="size-[18px] shrink-0 text-text-secondary" aria-hidden />
          <p className="min-w-0 flex-1 truncate type-body-dense text-text-primary">
            {value.label}
          </p>
          <Button
            ref={changeRef}
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => {
              followFocus.current = true
              choices.current += 1
              onChange(null)
            }}
            aria-label={`Change ${label.toLowerCase()}`}
          >
            Change
          </Button>
        </div>
      ) : (
        <>
          <div className="relative">
            <MagnifyingGlassIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-text-muted"
            />
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              enterKeyHint="search"
              role="combobox"
              aria-expanded={showList}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
              aria-invalid={error ? true : undefined}
              aria-describedby={message ? messageId : undefined}
              autoComplete="off"
              disabled={disabled}
              placeholder={placeholder}
              value={query}
              maxLength={120}
              onChange={(event) => {
                setQuery(event.target.value)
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
                // Keeps focus in the field, so the list is still there when the click lands.
                onPointerDown={(event) => event.preventDefault()}
              >
                {failed ? (
                  <div className="flex items-center justify-between gap-3 py-1 pr-1 pl-3">
                    <p className="type-body-dense text-text-secondary">
                      Place search isn&apos;t working right now.
                    </p>
                    <Button type="button" variant="ghost" size="sm" onClick={searchNow}>
                      Try again
                    </Button>
                  </div>
                ) : !current || searchState.isFetching ? (
                  <div
                    role="status"
                    aria-label="Searching"
                    className="flex flex-col gap-2 p-3"
                  >
                    <Skeleton className="h-4 w-2/3 rounded-[6px]" />
                    <Skeleton className="h-4 w-1/2 rounded-[6px]" />
                  </div>
                ) : hits.length === 0 ? (
                  <p className="px-3 py-3 type-body-dense text-text-secondary">
                    No places found. Try an area or city name.
                  </p>
                ) : (
                  <ul id={listId} role="listbox" aria-label={`${label} results`}>
                    {hits.map((hit, index) => (
                      <li
                        key={`${hit.place.lat},${hit.place.lng},${index}`}
                        id={`${listId}-${index}`}
                        role="option"
                        aria-selected={index === active}
                        onMouseEnter={() => setActive(index)}
                        onClick={() => pickResult(hit.place)}
                        className={cn(
                          'flex min-h-11 cursor-pointer items-start gap-3 rounded-sm px-3 py-2.5',
                          index === active && 'bg-elevated',
                        )}
                      >
                        <MapPinIcon
                          className="mt-0.5 size-4 shrink-0 text-text-muted"
                          aria-hidden
                        />
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate type-body-dense text-text-primary">
                            {hit.primary}
                          </span>
                          {hit.secondary && (
                            <span className="truncate type-caption text-text-secondary">
                              {hit.secondary}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="self-start"
            disabled={disabled}
            loading={locating}
            loadingText="Finding you"
            onClick={locate}
          >
            <CrosshairIcon size={18} aria-hidden />
            Use my location
          </Button>
        </>
      )}

      {message && (
        <FieldMessage id={messageId} error={!!error}>
          {message}
        </FieldMessage>
      )}
    </div>
  )
}
