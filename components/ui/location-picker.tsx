'use client'

import { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  MapPinIcon as MapPin,
  MagnifyingGlassIcon as Search,
  XIcon as X,
  CircleNotchIcon as Loader2,
} from '@phosphor-icons/react'
import { cn } from '@/lib/utils'

export interface LocationValue {
  name: string
  lat: number
  lng: number
}

interface NominatimResult {
  place_id: number
  display_name: string
  lat: string
  lon: string
}

interface LocationPickerProps {
  label?: string
  placeholder?: string
  value: LocationValue | null
  onChange: (value: LocationValue | null) => void
  pinColor?: 'green' | 'red' | 'amber' | 'blue'
  className?: string
  required?: boolean
}

export function LocationPicker({
  label,
  placeholder = 'Search for a location…',
  value,
  onChange,
  pinColor = 'blue',
  className,
  required,
}: LocationPickerProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<NominatimResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (query.length < 3) {
      setResults([])
      setShowResults(false)
      return
    }
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(async () => {
      setIsSearching(true)
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`,
          { headers: { 'Accept-Language': 'en' } },
        )
        const data: NominatimResult[] = await res.json()
        setResults(data)
        setShowResults(true)
      } catch {
        setResults([])
      } finally {
        setIsSearching(false)
      }
    }, 420)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [query])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowResults(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const pinColorClass: Record<string, string> = {
    green: 'text-success-text',
    red: 'text-error-text',
    amber: 'text-brand-primary-text',
    blue: 'text-info-text',
  }

  const handleSelect = (result: NominatimResult) => {
    const lat = parseFloat(result.lat)
    const lng = parseFloat(result.lon)
    const parts = result.display_name.split(', ')
    const name = parts.slice(0, 3).join(', ')
    onChange({ name, lat, lng })
    setQuery('')
    setResults([])
    setShowResults(false)
  }

  const handleClear = () => {
    onChange(null)
    setQuery('')
  }

  const bbox = value
    ? `${value.lng - 0.018},${value.lat - 0.018},${value.lng + 0.018},${value.lat + 0.018}`
    : null

  return (
    <div className={cn('space-y-2', className)} ref={containerRef}>
      {label && <Label>{label}</Label>}

      {value ? (
        <div className="rounded-sm border border-border bg-elevated overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2.5">
            <MapPin className={cn('w-4 h-4 shrink-0', pinColorClass[pinColor])} />
            <span className="flex-1 type-body-dense text-text-primary">{value.name}</span>
            <button
              type="button"
              onClick={handleClear}
              className="hit-area shrink-0 rounded-xs text-text-muted transition-colors hover:text-text-primary"
              aria-label="Clear location"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {bbox && (
            <iframe
              title={`Map: ${value.name}`}
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${value.lat},${value.lng}`}
              className="w-full h-40 border-t border-border"
              style={{ border: 0 }}
              loading="lazy"
            />
          )}
          <div className="px-3 py-1.5 border-t border-border">
            <p className="type-caption text-text-muted font-mono tabular-nums">
              {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
            </p>
          </div>
        </div>
      ) : (
        <div className="relative">
          <div className="relative">
            {isSearching ? (
              <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted animate-spin" />
            ) : (
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            )}
            <Input
              className="pl-10"
              placeholder={placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              required={required && !value}
              autoComplete="off"
            />
          </div>

          {showResults && results.length > 0 && (
            <div className="absolute z-50 w-full mt-1 bg-surface border border-border rounded-lg shadow-lg overflow-hidden p-1">
              {results.map((r) => {
                const parts = r.display_name.split(', ')
                const primary = parts[0]
                const secondary = parts.slice(1, 4).join(', ')
                return (
                  <button
                    key={r.place_id}
                    type="button"
                    className="w-full flex min-h-11 items-start gap-3 rounded-sm px-3 py-2.5 hover:bg-elevated focus-visible:bg-elevated transition-colors text-left"
                    onClick={() => handleSelect(r)}
                  >
                    <MapPin className="w-4 h-4 text-text-muted shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="type-body-dense text-text-primary truncate">
                        {primary}
                      </p>
                      <p className="type-caption text-text-secondary truncate">
                        {secondary}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          {showResults && results.length === 0 && !isSearching && query.length >= 3 && (
            <div className="absolute z-50 w-full mt-1 bg-surface border border-border rounded-lg shadow-lg px-3 py-3">
              <p className="type-body-dense text-text-secondary text-center">
                No places found for &quot;{query}&quot;
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
