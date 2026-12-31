'use client'

import * as React from 'react'
import Link from 'next/link'
import { CaretDownIcon } from '@phosphor-icons/react'

import { SearchInput, Toolbar } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

import {
  BROWSE_SORTS,
  LISTING_CATEGORIES,
  LISTING_CONDITIONS,
  browseHref,
  type BrowseParams,
  type BrowseSort,
  type ListingConditionValue,
} from '../_lib/browse-params'
import type { BrowseArea } from '../_lib/area'
import { formatPrice } from '../_lib/format'
import { AreaButton } from './area-dialog'

const ANY = 'any'

/**
 * Search, condition, price and sort (toolbar) plus the category filter row. Every control
 * writes the URL; the server re-renders the page with the matching `GET /public/marketplace`
 * query. Nothing filters client-side, so the total and the pages always agree.
 */
export function BrowseFilters({
  params,
  onNavigate,
  onChooseArea,
}: {
  params: BrowseParams
  onNavigate: (href: string, options?: { replace?: boolean }) => void
  onChooseArea: (area: BrowseArea | null) => void
}) {
  return (
    <div className="flex flex-col gap-1">
      <Toolbar
        className="pb-3"
        search={
          <SearchInput
            value={params.search ?? ''}
            onValueChange={(value) =>
              // Typing replaces the history entry instead of adding one per keystroke pause.
              onNavigate(browseHref(params, { search: value.trim() || undefined }), {
                replace: true,
              })
            }
            debounceMs={400}
            placeholder="Search listings"
            maxLength={100}
          />
        }
        filters={
          <>
            <AreaButton area={params.area} onChoose={onChooseArea} />

            <Select
              value={params.condition ?? ANY}
              onValueChange={(value) =>
                onNavigate(
                  browseHref(params, {
                    condition:
                      value === ANY ? undefined : (value as ListingConditionValue),
                  }),
                )
              }
            >
              <SelectTrigger className="w-[168px]" aria-label="Condition">
                <SelectValue placeholder="Any condition" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>Any condition</SelectItem>
                {LISTING_CONDITIONS.map((condition) => (
                  <SelectItem key={condition} value={condition}>
                    {condition}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <PriceFilter params={params} onNavigate={onNavigate} />

            <Select
              value={params.sort}
              onValueChange={(value) =>
                onNavigate(browseHref(params, { sort: value as BrowseSort }))
              }
            >
              <SelectTrigger className="w-[196px]" aria-label="Sort by">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BROWSE_SORTS.filter(
                  (sort) => sort.value !== 'distance' || params.area,
                ).map((sort) => (
                  <SelectItem key={sort.value} value={sort.value}>
                    {sort.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      <nav aria-label="Categories" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-2 py-1">
          <li>
            <CategoryChip
              href={browseHref(params, { category: undefined })}
              active={!params.category}
              onNavigate={onNavigate}
            >
              All
            </CategoryChip>
          </li>
          {LISTING_CATEGORIES.map((category) => (
            <li key={category.value}>
              <CategoryChip
                href={browseHref(params, { category: category.value })}
                active={params.category === category.value}
                onNavigate={onNavigate}
              >
                {category.label}
              </CategoryChip>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

/**
 * Filter chip (01 §4.7) as a link: the URL carries the filter. A plain click goes through
 * the browser's transition, so the results dim while the next page loads.
 */
function CategoryChip({
  href,
  active,
  onNavigate,
  children,
}: {
  href: string
  active: boolean
  onNavigate: (href: string) => void
  children: React.ReactNode
}) {
  return (
    <Chip asChild selected={active}>
      <Link
        href={href}
        scroll={false}
        aria-current={active ? 'page' : undefined}
        onNavigate={(event) => {
          event.preventDefault()
          onNavigate(href)
        }}
      >
        {children}
      </Link>
    </Chip>
  )
}

function priceSummary(params: BrowseParams): string {
  const { minPrice, maxPrice } = params
  if (minPrice && maxPrice) return `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`
  if (minPrice) return `From ${formatPrice(minPrice)}`
  if (maxPrice) return `Up to ${formatPrice(maxPrice)}`
  return 'Any price'
}

function PriceFilter({
  params,
  onNavigate,
}: {
  params: BrowseParams
  onNavigate: (href: string) => void
}) {
  const [open, setOpen] = React.useState(false)
  const [min, setMin] = React.useState(params.minPrice ? String(params.minPrice) : '')
  const [max, setMax] = React.useState(params.maxPrice ? String(params.maxPrice) : '')
  const [error, setError] = React.useState<string | null>(null)
  const active = params.minPrice !== undefined || params.maxPrice !== undefined

  const onOpenChange = (next: boolean) => {
    if (next) {
      // Start from what the URL says, not from an abandoned edit.
      setMin(params.minPrice ? String(params.minPrice) : '')
      setMax(params.maxPrice ? String(params.maxPrice) : '')
      setError(null)
    }
    setOpen(next)
  }

  const apply = (event: React.FormEvent) => {
    event.preventDefault()
    const minValue = min ? Number(min) : undefined
    const maxValue = max ? Number(max) : undefined
    const invalid = [minValue, maxValue].some(
      (v) => v !== undefined && (!Number.isFinite(v) || v <= 0),
    )
    if (invalid) {
      setError('Enter whole amounts above zero, or leave a box empty.')
      return
    }
    if (minValue !== undefined && maxValue !== undefined && minValue > maxValue) {
      setError('The minimum is higher than the maximum.')
      return
    }
    setOpen(false)
    onNavigate(
      browseHref(params, {
        minPrice: minValue ? Math.round(minValue) : undefined,
        maxPrice: maxValue ? Math.round(maxValue) : undefined,
      }),
    )
  }

  const clear = () => {
    setOpen(false)
    onNavigate(browseHref(params, { minPrice: undefined, maxPrice: undefined }))
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          aria-label={`Price: ${priceSummary(params)}`}
          className={cn(
            'justify-between gap-2 font-sans font-normal',
            active && 'border-brand-primary text-brand-primary-text',
          )}
        >
          <span className="tabular-nums">{priceSummary(params)}</span>
          <CaretDownIcon aria-hidden size={16} className="text-text-muted" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[300px]">
        <form onSubmit={apply} className="flex flex-col gap-4" noValidate>
          <p className="type-title-sm text-text-primary">Price in rupees</p>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Minimum">
              <Input
                inputMode="numeric"
                type="number"
                min={1}
                step={1}
                value={min}
                onChange={(e) => setMin(e.target.value)}
                placeholder="No minimum"
              />
            </FormField>
            <FormField label="Maximum">
              <Input
                inputMode="numeric"
                type="number"
                min={1}
                step={1}
                value={max}
                onChange={(e) => setMax(e.target.value)}
                placeholder="No maximum"
              />
            </FormField>
          </div>
          {error && (
            <p role="alert" className="type-caption text-error-text">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            {active && (
              <Button type="button" variant="ghost" size="sm" onClick={clear}>
                Clear
              </Button>
            )}
            <Button type="submit" size="sm">
              Apply
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}
