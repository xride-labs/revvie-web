/**
 * URL state for the public marketplace browse page. Every filter is a real query param of
 * `GET /public/marketplace` (backend `publicListingQuerySchema`: page, limit<=50, category,
 * condition, minPrice, maxPrice, search, sort). The URL is the single source of truth, so a
 * filtered view is bookmarkable and shareable, and the server renders it.
 */

export const BROWSE_PAGE_SIZE = 24

/** The backend's create-listing enum (`createListingSchema.category`). */
export const LISTING_CATEGORIES = [
  { value: 'Motorcycle', label: 'Motorcycles' },
  { value: 'Parts', label: 'Parts' },
  { value: 'Accessories', label: 'Accessories' },
  { value: 'Gear', label: 'Riding gear' },
  { value: 'Other', label: 'Other' },
] as const

/** The backend's create-listing enum (`createListingSchema.condition`). */
export const LISTING_CONDITIONS = ['New', 'Like New', 'Good', 'Fair', 'Poor'] as const

export const BROWSE_SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
] as const

export type ListingCategoryValue = (typeof LISTING_CATEGORIES)[number]['value']
export type ListingConditionValue = (typeof LISTING_CONDITIONS)[number]
export type BrowseSort = (typeof BROWSE_SORTS)[number]['value']

export interface BrowseParams {
  category?: ListingCategoryValue
  condition?: ListingConditionValue
  minPrice?: number
  maxPrice?: number
  search?: string
  sort: BrowseSort
  page: number
}

export const DEFAULT_BROWSE_PARAMS: BrowseParams = { sort: 'newest', page: 1 }

/**
 * Category links shipped before the redesign used values the backend never stored
 * ("Bikes"). Keep those old URLs working by mapping them onto the real value.
 */
const LEGACY_CATEGORY: Record<string, ListingCategoryValue> = {
  Bikes: 'Motorcycle',
  bikes: 'Motorcycle',
  motorcycle: 'Motorcycle',
  parts: 'Parts',
  accessories: 'Accessories',
  gear: 'Gear',
}

type RawParams = Record<string, string | string[] | undefined>

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value
  const trimmed = v?.trim()
  return trimmed ? trimmed : undefined
}

function positiveNumber(value: string | undefined): number | undefined {
  if (!value) return undefined
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined
}

/** Parses untrusted search params; anything unknown or malformed is dropped, never sent. */
export function parseBrowseParams(raw: RawParams): BrowseParams {
  const categoryRaw = first(raw.category)
  const category =
    LISTING_CATEGORIES.find((c) => c.value === categoryRaw)?.value ??
    (categoryRaw ? LEGACY_CATEGORY[categoryRaw] : undefined)

  const conditionRaw = first(raw.condition)
  const condition = LISTING_CONDITIONS.find((c) => c === conditionRaw)

  const sortRaw = first(raw.sort)
  const sort = BROWSE_SORTS.find((s) => s.value === sortRaw)?.value ?? 'newest'

  let minPrice = positiveNumber(first(raw.minPrice))
  let maxPrice = positiveNumber(first(raw.maxPrice))
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    ;[minPrice, maxPrice] = [maxPrice, minPrice]
  }

  const search = first(raw.search ?? raw.q)?.slice(0, 100)
  const pageNum = Math.floor(Number(first(raw.page)))
  const page = Number.isFinite(pageNum) && pageNum > 1 ? Math.min(pageNum, 1000) : 1

  return {
    ...(category ? { category } : {}),
    ...(condition ? { condition } : {}),
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
    ...(search ? { search } : {}),
    sort,
    page,
  }
}

/** The query the server sends to `GET /public/marketplace`. */
export function toApiQuery(params: BrowseParams) {
  return {
    page: params.page,
    limit: BROWSE_PAGE_SIZE,
    sort: params.sort,
    category: params.category,
    condition: params.condition,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    search: params.search,
  }
}

/**
 * Builds the browse URL for `params` with `changes` applied. Changing any filter resets to
 * page 1 (the old page number would point past the new result set); only an explicit
 * `page` change keeps it. Defaults are left out so the canonical URL stays short.
 */
export function browseHref(
  params: BrowseParams,
  changes: Partial<BrowseParams> = {},
): string {
  const onlyPage = Object.keys(changes).length === 1 && 'page' in changes
  const next: BrowseParams = { ...params, ...changes }
  if (!onlyPage) next.page = 1

  const query = new URLSearchParams()
  if (next.search) query.set('search', next.search)
  if (next.category) query.set('category', next.category)
  if (next.condition) query.set('condition', next.condition)
  if (next.minPrice) query.set('minPrice', String(next.minPrice))
  if (next.maxPrice) query.set('maxPrice', String(next.maxPrice))
  if (next.sort && next.sort !== 'newest') query.set('sort', next.sort)
  if (next.page && next.page > 1) query.set('page', String(next.page))

  const qs = query.toString()
  return qs ? `/marketplace?${qs}` : '/marketplace'
}

/** Count of narrowing filters (search and sort excluded), for the "Clear filters" affordance. */
export function activeFilterCount(params: BrowseParams): number {
  return [
    params.category,
    params.condition,
    params.minPrice !== undefined || params.maxPrice !== undefined ? 'price' : undefined,
  ].filter(Boolean).length
}

export function hasNarrowing(params: BrowseParams): boolean {
  return activeFilterCount(params) > 0 || !!params.search
}

export function categoryLabel(value: string | null | undefined): string | null {
  if (!value) return null
  return LISTING_CATEGORIES.find((c) => c.value === value)?.label ?? value
}
