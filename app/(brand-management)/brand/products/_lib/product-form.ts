import type { BadgeTone } from '@/components/ui/badge'
import type {
  BrandProduct,
  BrandProductCategory,
  ProductAvailability,
} from '@/entities/business/model'
import type { CreateBrandProductInput } from '@/features/business/schemas'

export const PRODUCT_CATEGORIES: { value: BrandProductCategory; label: string }[] = [
  { value: 'MOTORCYCLE', label: 'Motorcycle' },
  { value: 'HELMET', label: 'Helmet' },
  { value: 'JACKET', label: 'Jacket' },
  { value: 'GEAR', label: 'Gear' },
  { value: 'GLOVES', label: 'Gloves' },
  { value: 'BOOTS', label: 'Boots' },
  { value: 'PANTS', label: 'Pants' },
  { value: 'PARTS', label: 'Parts' },
  { value: 'ACCESSORIES', label: 'Accessories' },
  { value: 'TYRES', label: 'Tyres' },
  { value: 'ELECTRONICS', label: 'Electronics' },
  { value: 'LIGHTING', label: 'Lighting' },
  { value: 'LUBRICANTS', label: 'Lubricants' },
  { value: 'TOOLS', label: 'Tools' },
  { value: 'APPAREL', label: 'Apparel' },
  { value: 'MEMORABILIA', label: 'Memorabilia' },
  { value: 'OTHER', label: 'Other' },
]

export const PRODUCT_CATEGORY_LABEL = Object.fromEntries(
  PRODUCT_CATEGORIES.map((c) => [c.value, c.label]),
) as Record<BrandProductCategory, string>

export const AVAILABILITY: Record<ProductAvailability, { label: string; tone: BadgeTone }> = {
  IN_STOCK: { label: 'In stock', tone: 'live' },
  OUT_OF_STOCK: { label: 'Out of stock', tone: 'danger' },
  PRE_ORDER: { label: 'Pre-order', tone: 'info' },
  DISCONTINUED: { label: 'Discontinued', tone: 'neutral' },
}

/** Page copy by the business's primary category (a helmet seller manages "helmets"). */
export const CATALOGUE_COPY: Record<string, { title: string; addLabel: string; noun: string }> = {
  BRAND: { title: 'Products', addLabel: 'Add product', noun: 'product' },
  GEAR_SELLER: { title: 'Gear', addLabel: 'Add gear', noun: 'item' },
  HELMET_SELLER: { title: 'Helmets', addLabel: 'Add helmet', noun: 'helmet' },
  PARTS_SELLER: { title: 'Parts', addLabel: 'Add part', noun: 'part' },
  SERVICE_STORE: { title: 'Products', addLabel: 'Add product', noun: 'product' },
  MECHANIC: { title: 'Parts and products', addLabel: 'Add product', noun: 'product' },
  MARKETPLACE_SELLER: { title: 'Products', addLabel: 'Add product', noun: 'product' },
  CONSULTATION: { title: 'Products', addLabel: 'Add item', noun: 'item' },
}

export const MAX_PRODUCT_IMAGES = 10

export interface ProductFormValues {
  title: string
  category: BrandProductCategory
  availability: ProductAvailability
  price: string
  stockQty: string
  sku: string
  description: string
  tags: string
  images: string[]
}

export type ProductFormErrors = Partial<Record<keyof ProductFormValues, string>>

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  title: '',
  category: 'OTHER',
  availability: 'IN_STOCK',
  price: '',
  stockQty: '',
  sku: '',
  description: '',
  tags: '',
  images: [],
}

export function stockQtyOf(p: Pick<BrandProduct, 'specs'>): number | undefined {
  const qty = p.specs?.stockQty
  return typeof qty === 'number' ? qty : undefined
}

export function productToFormValues(p: BrandProduct): ProductFormValues {
  const qty = stockQtyOf(p)
  return {
    title: p.title,
    category: p.category,
    availability: p.availability,
    price: p.price != null ? String(p.price) : '',
    stockQty: qty != null ? String(qty) : '',
    sku: p.sku ?? '',
    description: p.description ?? '',
    tags: p.tags.join(', '),
    images: [...(p.images ?? [])],
  }
}

export function parseTags(raw: string): string[] {
  const seen = new Set<string>()
  for (const t of raw.split(',')) {
    const tag = t.trim()
    if (tag) seen.add(tag)
  }
  return [...seen]
}

/** Limits from the backend `createProductSchema` (business.routes.ts). */
export function validateProductForm(v: ProductFormValues): ProductFormErrors {
  const e: ProductFormErrors = {}
  const t = v.title.trim()
  if (t.length < 2) e.title = 'Enter a name of at least 2 characters.'
  else if (t.length > 200) e.title = 'Keep the name under 200 characters.'
  if (v.price.trim()) {
    const n = Number(v.price)
    if (!Number.isFinite(n) || n <= 0) e.price = 'Enter a price above 0, or leave it empty.'
  }
  if (v.stockQty.trim()) {
    const n = Number(v.stockQty)
    if (!Number.isInteger(n) || n < 0) e.stockQty = 'Enter a whole number of 0 or more.'
  }
  if (v.sku.trim().length > 80) e.sku = 'Keep the SKU under 80 characters.'
  if (v.description.length > 5000) e.description = 'Keep it under 5000 characters.'
  const tags = parseTags(v.tags)
  if (tags.length > 20) e.tags = 'Use at most 20 tags.'
  else if (tags.some((tag) => tag.length > 40)) e.tags = 'Keep each tag under 40 characters.'
  if (v.images.length > MAX_PRODUCT_IMAGES) e.images = `Use at most ${MAX_PRODUCT_IMAGES} photos.`
  return e
}

/**
 * Form values → product body. `specs` keeps any keys the product already had (only
 * `stockQty` is edited here).
 */
export function toProductPayload(
  v: ProductFormValues,
  existingSpecs?: Record<string, unknown> | null,
): Omit<CreateBrandProductInput, 'isActive' | 'isFeatured'> {
  const specs: Record<string, unknown> = { ...(existingSpecs ?? {}) }
  if (v.stockQty.trim()) specs.stockQty = Number(v.stockQty)
  else delete specs.stockQty
  return {
    title: v.title.trim(),
    category: v.category,
    availability: v.availability,
    price: v.price.trim() ? Number(v.price) : null,
    currency: 'INR',
    sku: v.sku.trim() || null,
    description: v.description.trim() || null,
    tags: parseTags(v.tags),
    images: v.images,
    specs: Object.keys(specs).length > 0 ? specs : null,
  }
}
