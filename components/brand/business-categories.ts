import type { BusinessCategory } from '@/entities/business/model'

/** Business kinds a brand can pick (CLUB is a backend category, not offered here). */
export const BUSINESS_CATEGORY_OPTIONS: {
  value: BusinessCategory
  label: string
  description: string
}[] = [
  { value: 'BRAND', label: 'Brand or manufacturer', description: 'Motorcycle and gear brands, OEMs, official distributors' },
  { value: 'GEAR_SELLER', label: 'Gear and apparel', description: 'Jackets, gloves, riding pants, protective gear' },
  { value: 'HELMET_SELLER', label: 'Helmets', description: 'Helmets, visors, intercoms' },
  { value: 'PARTS_SELLER', label: 'Parts and accessories', description: 'Spares, upgrades, accessories' },
  { value: 'SERVICE_STORE', label: 'Service centre or workshop', description: 'Service centres, garages, authorised workshops' },
  { value: 'MECHANIC', label: 'Independent mechanic', description: 'Freelance technicians, roadside help' },
  { value: 'MARKETPLACE_SELLER', label: 'Marketplace seller', description: 'Dealers selling across categories' },
  { value: 'CONSULTATION', label: 'Consultation', description: 'Riding coaches, tour planners, advisors' },
]

export const MAX_BUSINESS_CATEGORIES = 5
