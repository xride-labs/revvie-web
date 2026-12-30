'use client'

import * as React from 'react'
import { CrosshairIcon, MapPinIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { nearestCity, searchCities, type City } from '@/features/places/cities'

import {
  DEFAULT_RADIUS_KM,
  RADIUS_PRESETS,
  normaliseArea,
  type BrowseArea,
} from '../_lib/area'

export const areaName = (area: BrowseArea) =>
  area.label === 'you' ? 'Near you' : area.label

/**
 * City and radius for browsing. Choosing a city (or the device's position) applies at once;
 * with an area already chosen, a radius applies at once too.
 */
export function AreaButton({
  area,
  onChoose,
}: {
  area?: BrowseArea
  onChoose: (area: BrowseArea | null) => void
}) {
  const [open, setOpen] = React.useState(false)
  const summary = area ? `${areaName(area)} · ${area.radiusKm} km` : 'All India'

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        onClick={() => setOpen(true)}
        aria-label={`Area: ${summary}`}
        aria-haspopup="dialog"
      >
        <MapPinIcon aria-hidden size={18} />
        {summary}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="form">
          <DialogHeader>
            <DialogTitle>Choose your area</DialogTitle>
            <DialogDescription>
              Listings are shown within this distance.
            </DialogDescription>
          </DialogHeader>
          {/* Mounted with the dialog, so a closed picker keeps no half-typed state. */}
          <AreaChoices
            area={area}
            onChoose={(next) => {
              setOpen(false)
              onChoose(next)
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}

function AreaChoices({
  area,
  onChoose,
}: {
  area?: BrowseArea
  onChoose: (area: BrowseArea | null) => void
}) {
  const [radiusKm, setRadiusKm] = React.useState(area?.radiusKm ?? DEFAULT_RADIUS_KM)
  const [query, setQuery] = React.useState('')
  const [locating, setLocating] = React.useState(false)
  const [problem, setProblem] = React.useState<string | null>(null)
  const cities = searchCities(query)
  // The location can answer late: use the distance shown then, and drop the answer if
  // something else was chosen or the dialog was closed.
  const radiusRef = React.useRef(radiusKm)
  const waiting = React.useRef(true)
  React.useEffect(() => {
    waiting.current = true
    return () => {
      waiting.current = false
    }
  }, [])

  const choose = (next: BrowseArea | null) => {
    waiting.current = false
    onChoose(next)
  }

  const chooseRadius = (next: number) => {
    radiusRef.current = next
    setRadiusKm(next)
    if (area) choose({ ...area, radiusKm: next })
  }

  const chooseCity = (city: City) =>
    choose({ lat: city.lat, lng: city.lng, radiusKm, label: city.name })

  const locate = () => {
    setProblem(null)
    if (!('geolocation' in navigator)) {
      setProblem("This browser can't share its location. Pick a city instead.")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!waiting.current) return
        setLocating(false)
        const near = nearestCity(coords.latitude, coords.longitude)
        const next = normaliseArea({
          lat: coords.latitude,
          lng: coords.longitude,
          radiusKm: radiusRef.current,
          label: near?.name ?? 'you',
        })
        if (next) choose(next)
      },
      (reason) => {
        if (!waiting.current) return
        setLocating(false)
        setProblem(
          reason?.code === 1
            ? 'Location is blocked. Pick a city instead.'
            : "Couldn't get your location. Pick a city instead.",
        )
      },
      { timeout: 10_000 },
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Distance" className="flex flex-wrap gap-2 py-1">
        {RADIUS_PRESETS.map((preset) => (
          <Chip
            key={preset}
            selected={preset === radiusKm}
            onClick={() => chooseRadius(preset)}
          >
            {preset} km
          </Chip>
        ))}
      </div>

      <Button
        type="button"
        variant="secondary"
        loading={locating}
        loadingText="Finding you"
        onClick={locate}
      >
        <CrosshairIcon aria-hidden size={18} />
        Use my location
      </Button>
      {problem && (
        <p role="alert" className="type-caption text-error-text">
          {problem}
        </p>
      )}

      <Input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || !query.trim() || !cities[0]) return
          event.preventDefault()
          chooseCity(cities[0])
        }}
        enterKeyHint="go"
        placeholder="Search cities"
        aria-label="Search cities"
      />
      {cities.length === 0 ? (
        <p className="type-body-dense text-text-secondary">
          No city by that name. Pick one nearby and widen the distance.
        </p>
      ) : (
        <ul
          aria-label="Cities"
          className="max-h-60 divide-y divide-hairline overflow-y-auto rounded-sm border border-border"
        >
          {cities.map((city) => (
            <li key={city.name}>
              <button
                type="button"
                onClick={() => chooseCity(city)}
                className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary"
              >
                <span className="type-body-dense text-text-primary">{city.name}</span>
                <span className="truncate type-caption text-text-muted">
                  {city.state}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {area && (
        <Button type="button" variant="ghost" onClick={() => choose(null)}>
          Show all India
        </Button>
      )}
    </div>
  )
}
