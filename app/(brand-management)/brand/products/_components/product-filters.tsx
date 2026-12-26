'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SearchInput, Toolbar } from '@/components/patterns'
import type { BrandProductCategory, ProductAvailability } from '@/entities/business/model'

import { AVAILABILITY, PRODUCT_CATEGORY_LABEL } from '../_lib/product-form'

export interface ProductFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  category: BrandProductCategory | 'ALL'
  onCategoryChange: (value: BrandProductCategory | 'ALL') => void
  availability: ProductAvailability | 'ALL'
  onAvailabilityChange: (value: ProductAvailability | 'ALL') => void
  /** Categories that actually occur in the catalogue, with counts. */
  categoryCounts: Map<BrandProductCategory, number>
}

/** Filters over the loaded catalogue (the API returns the whole catalogue in one list). */
export function ProductFilters({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  availability,
  onAvailabilityChange,
  categoryCounts,
}: ProductFiltersProps) {
  const categories = [...categoryCounts.entries()].sort((a, b) =>
    (PRODUCT_CATEGORY_LABEL[a[0]] ?? a[0]).localeCompare(PRODUCT_CATEGORY_LABEL[b[0]] ?? b[0]),
  )
  return (
    <Toolbar
      search={
        <SearchInput
          value={search}
          onValueChange={onSearchChange}
          placeholder="Search by name or SKU"
        />
      }
      filters={
        <>
          <Select
            value={category}
            onValueChange={(v) => onCategoryChange(v as BrandProductCategory | 'ALL')}
          >
            <SelectTrigger className="w-full sm:w-48" aria-label="Filter by category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All categories</SelectItem>
              {categories.map(([c, n]) => (
                <SelectItem key={c} value={c}>
                  {PRODUCT_CATEGORY_LABEL[c] ?? c} ({n})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={availability}
            onValueChange={(v) => onAvailabilityChange(v as ProductAvailability | 'ALL')}
          >
            <SelectTrigger className="w-full sm:w-44" aria-label="Filter by availability">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Any availability</SelectItem>
              {(Object.keys(AVAILABILITY) as ProductAvailability[]).map((a) => (
                <SelectItem key={a} value={a}>
                  {AVAILABILITY[a].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </>
      }
    />
  )
}
