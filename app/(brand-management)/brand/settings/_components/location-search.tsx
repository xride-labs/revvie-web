'use client'

import { useState } from 'react'
import { CrosshairIcon, MagnifyingGlassIcon, MapPinIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { FieldMessage } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { describeError } from '@/components/patterns'
import {
  useLazyBusinessGeoReverseQuery,
  useLazyBusinessGeoSearchQuery,
  type BusinessPlace,
} from '@/features/business/geo'

/**
 * Address lookup through the backend geo proxy (`/geo/search`, `/geo/reverse`). Picking a
 * result fills the address fields and coordinates in the parent form; nothing is saved
 * until the form is saved.
 */
export function LocationSearch({ onPick }: { onPick: (place: BusinessPlace) => void }) {
  const [query, setQuery] = useState('')
  const [search, searchState] = useLazyBusinessGeoSearchQuery()
  const [reverse, reverseState] = useLazyBusinessGeoReverseQuery()
  const [results, setResults] = useState<BusinessPlace[] | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)

  const runSearch = async () => {
    const q = query.trim()
    setMessage(null)
    if (q.length < 2) {
      setMessage('Type at least 2 characters.')
      return
    }
    try {
      const found = await search({ q, final: true }).unwrap()
      setResults(found)
      if (found.length === 0) setMessage('No places found. Try a street, area or city name.')
    } catch (err) {
      setResults(null)
      setMessage(
        describeError(err).status === 503
          ? 'Address search is unavailable right now. Enter the address by hand.'
          : "Couldn't search right now. Enter the address by hand or try again.",
      )
    }
  }

  const locateMe = () => {
    setMessage(null)
    if (!('geolocation' in navigator)) {
      setMessage("This browser can't share its location. Search for the address instead.")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        try {
          const place = await reverse({ lat, lng }).unwrap()
          onPick(
            place
              ? { ...place, latitude: lat, longitude: lng }
              : {
                  id: 'here',
                  label: 'Current location',
                  detail: '',
                  addressLine1: null,
                  city: null,
                  region: null,
                  country: null,
                  latitude: lat,
                  longitude: lng,
                },
          )
          setMessage(
            place
              ? 'Filled from your current location. Check the address before saving.'
              : 'Coordinates set. Enter the address by hand.',
          )
        } catch {
          onPick({
            id: 'here',
            label: 'Current location',
            detail: '',
            addressLine1: null,
            city: null,
            region: null,
            country: null,
            latitude: lat,
            longitude: lng,
          })
          setMessage('Coordinates set, but the address lookup failed. Enter the address by hand.')
        } finally {
          setLocating(false)
        }
      },
      () => {
        setLocating(false)
        setMessage('Location permission was refused. Search for the address instead.')
      },
      { timeout: 10_000 },
    )
  }

  return (
    <div className="flex flex-col gap-[7px]">
      <Label htmlFor="location-search">Find the address</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="location-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void runSearch()
            }
          }}
          placeholder="Shop name, street or area"
          aria-describedby="location-search-message"
        />
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => void runSearch()}
            loading={searchState.isFetching}
          >
            <MagnifyingGlassIcon size={18} aria-hidden />
            Search
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={locateMe}
            loading={locating || reverseState.isFetching}
          >
            <CrosshairIcon size={18} aria-hidden />
            Use my location
          </Button>
        </div>
      </div>
      <div id="location-search-message" aria-live="polite">
        {message && <FieldMessage>{message}</FieldMessage>}
      </div>
      {results && results.length > 0 && (
        <ul
          aria-label="Address results"
          className="divide-y divide-hairline overflow-hidden rounded-sm border border-border"
        >
          {results.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(r)
                  setResults(null)
                  setMessage('Address filled in. Check it before saving.')
                }}
                className="flex min-h-12 w-full items-start gap-3 px-3 py-2.5 text-left hover:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary"
              >
                <MapPinIcon size={18} className="mt-0.5 shrink-0 text-text-muted" aria-hidden />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate type-body-dense text-text-primary">{r.label}</span>
                  {r.detail && (
                    <span className="truncate type-caption text-text-secondary">{r.detail}</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
