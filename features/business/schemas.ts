import { z } from 'zod'

import { paginationSchema } from '@/entities/shared/model'
import {
  adCampaignSchema,
  adPlacementSlotSchema,
  brandProductCategorySchema,
  brandTeamMemberSchema,
  businessCategorySchema,
  businessProfileSchema,
  discountSchema,
  productAvailabilitySchema,
  serviceCategorySchema,
  serviceListingSchema,
} from '@/entities/business/model'

const teamMemberRoleSchema = z.enum(['ADMIN', 'MODERATOR', 'MEMBER'])

/** Seller details buyers are shown under the e-commerce rules. */
export interface BusinessLegal {
  legalName?: string | null
  registeredAddress?: string | null
  gstin?: string | null
  udyamNumber?: string | null
  grievanceContact?: string | null
}

export const businessListResponseSchema = z.object({
  items: z.array(businessProfileSchema),
  pagination: paginationSchema,
})

/** `GET /business/me` returns the array bare, no `{ items }` wrapper: the businesses the
 *  rider owns, then the ones they work for, each with what they may do there. */
export const myBusinessesResponseSchema = z.array(
  businessProfileSchema.extend({
    viewerRole: z.string().nullable().optional(),
    viewerPermissions: z.array(z.string()).optional(),
  }),
)

export const billingStatusSchema = z.object({
  tier: z.enum(['FREE', 'PRO']),
  expiresAt: z.string().nullable(),
})

/** `GET /business/:id/analytics` — verified against `business.routes.ts` directly. */
export const businessAnalyticsSchema = z.object({
  campaigns: z.number(),
  discounts: z.number(),
  listings: z.number(),
  totalImpressions: z.number(),
  totalClicks: z.number(),
})

// ── Inputs ───────────────────────────────────────────────────────────────────

/** `POST /business` — a separate, deliberately minimal backend schema from update:
 *  the wizard creates a draft with just these three fields, then fills in the rest
 *  via PATCH. Not derived from `updateBusinessInputSchema` — they're independent. */
export const createBusinessInputSchema = z.object({
  categories: z.array(businessCategorySchema).min(1).max(5),
  displayName: z.string().trim().min(2).max(100),
  tagline: z.string().trim().max(200).optional(),
})

/** `PATCH /business/:id` — every field optional (partial drafts), and most are
 *  nullable (clearing a field sends `null`, not omission). Verified against the
 *  backend's `updateBusinessSchema` in `business.routes.ts` directly. */
export const updateBusinessInputSchema = z.object({
  categories: z.array(businessCategorySchema).min(1).max(5).optional(),
  displayName: z.string().trim().min(2).max(100).optional(),
  tagline: z.string().trim().max(200).optional().nullable(),
  description: z.string().trim().max(5000).optional().nullable(),
  logoUrl: z.string().optional().nullable(),
  bannerUrl: z.string().optional().nullable(),
  phone: z.string().max(40).optional().nullable(),
  email: z.string().email().optional().nullable(),
  websiteUrl: z.string().optional().nullable(),
  addressLine1: z.string().max(200).optional().nullable(),
  addressLine2: z.string().max(200).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  region: z.string().max(100).optional().nullable(),
  country: z.string().max(100).optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  pricingTier: z.enum(['BASIC', 'PRO', 'ENTERPRISE']).optional().nullable(),
  onboardingCompleted: z.boolean().optional(),
  legalName: z.string().max(200).optional().nullable(),
  registeredAddress: z.string().max(500).optional().nullable(),
  gstin: z.string().optional().nullable(),
  udyamNumber: z.string().optional().nullable(),
  grievanceContact: z.string().max(300).optional().nullable(),
})

/** `POST /business/:id/campaigns` — verified against the backend's
 *  `createCampaignSchema` in `business.routes.ts` directly. `ctaUrl` is nullable, not
 *  just optional; `budgetPaise` must be at least ₹100. */
export const createCampaignInputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  ctaLabel: z.string().trim().min(1).max(40),
  ctaUrl: z.string().optional().nullable(),
  deepLink: z.string().max(200).optional().nullable(),
  /** Left out, the server uses the business cover photo. */
  imageUrl: z.string().url().optional(),
  videoUrl: z.string().optional().nullable(),
  startsAt: z.string(),
  endsAt: z.string(),
  budgetPaise: z.number().int().min(10_000),
  dailyBudgetPaise: z.number().int().min(100).optional().nullable(),
  slots: z.array(adPlacementSlotSchema).min(1),
  targetTags: z.array(z.string()).default([]),
  radiusKm: z.number().int().min(1).max(500).optional().nullable(),
  targetBikeTypes: z.array(z.string()).default([]),
  impressionCap: z.number().int().positive().optional().nullable(),
})

export const updateCampaignInputSchema = createCampaignInputSchema.partial()

/** `POST /business/:id/discounts` — verified against `createDiscountSchema` in
 *  `business.routes.ts`. Every optional field is nullable too (clearing sends `null`). */
export const createDiscountInputSchema = z.object({
  code: z.string().trim().max(40).optional().nullable(),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  percentOff: z.number().int().min(1).max(100).optional().nullable(),
  amountOffPaise: z.number().int().min(1).optional().nullable(),
  validFrom: z.string(),
  validUntil: z.string(),
  /** Staff only; the server ignores it from owners. */
  isFeatured: z.boolean().optional(),
})

export const updateDiscountInputSchema = createDiscountInputSchema.partial()

/** `POST /business/:id/members` / `PATCH /business/:id/members/:userId/role` — verified
 *  against `inviteMemberSchema`/`updateMemberRoleSchema` in `business.routes.ts`. No
 *  `OWNER` in the settable set — ownership isn't assigned via this route. */
export const inviteTeamMemberInputSchema = z.object({
  email: z.string().email(),
  role: teamMemberRoleSchema.default('MEMBER'),
})

export const updateTeamMemberRoleInputSchema = z.object({
  role: teamMemberRoleSchema,
})

/** `POST /business/:id/services` — verified against `createServiceSchema` in
 *  `business.routes.ts`; `category` defaults server-side too. */
export const createServiceInputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional().nullable(),
  category: serviceCategorySchema.default('GENERAL_SERVICE'),
  priceRange: z.string().max(60).optional().nullable(),
  duration: z.string().max(60).optional().nullable(),
  isActive: z.boolean().default(true),
})

export const updateServiceInputSchema = createServiceInputSchema.partial()

/** `POST /business/:id/products` — verified against `createProductSchema` in
 *  `business.routes.ts`. */
export const createBrandProductInputSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).optional().nullable(),
  sku: z.string().trim().max(80).optional().nullable(),
  category: brandProductCategorySchema.default('OTHER'),
  price: z.number().positive().optional().nullable(),
  currency: z.string().max(10).default('INR'),
  images: z.array(z.string()).max(10).default([]),
  availability: productAvailabilitySchema.default('IN_STOCK'),
  tags: z.array(z.string().max(40)).max(20).default([]),
  specs: z.record(z.string(), z.unknown()).optional().nullable(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
})

export const updateBrandProductInputSchema = createBrandProductInputSchema.partial()

export type BusinessListResponse = z.infer<typeof businessListResponseSchema>
export type MyBusinessesResponse = z.infer<typeof myBusinessesResponseSchema>
export type BillingStatus = z.infer<typeof billingStatusSchema>
export type InviteTeamMemberInput = z.infer<typeof inviteTeamMemberInputSchema>
export type UpdateTeamMemberRoleInput = z.infer<typeof updateTeamMemberRoleInputSchema>
export type BusinessAnalytics = z.infer<typeof businessAnalyticsSchema>
export type CreateBusinessInput = z.infer<typeof createBusinessInputSchema>
export type UpdateBusinessInput = z.infer<typeof updateBusinessInputSchema>
export type CreateCampaignInput = z.infer<typeof createCampaignInputSchema>
export type UpdateCampaignInput = z.infer<typeof updateCampaignInputSchema>
export type CreateDiscountInput = z.infer<typeof createDiscountInputSchema>
export type UpdateDiscountInput = z.infer<typeof updateDiscountInputSchema>
export type CreateServiceInput = z.infer<typeof createServiceInputSchema>
export type UpdateServiceInput = z.infer<typeof updateServiceInputSchema>
export type CreateBrandProductInput = z.infer<typeof createBrandProductInputSchema>
export type UpdateBrandProductInput = z.infer<typeof updateBrandProductInputSchema>

export const businessDocumentSchema = z.object({
  type: z.string(),
  url: z.string(),
  uploadedAt: z.string().optional(),
})
export type BusinessDocument = z.infer<typeof businessDocumentSchema>

export const businessInquirySchema = z.object({
  id: z.string(),
  businessId: z.string(),
  fromUserId: z.string(),
  subject: z.string(),
  message: z.string(),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']),
  createdAt: z.string(),
  updatedAt: z.string(),
  fromUser: z
    .object({
      id: z.string(),
      name: z.string().nullable(),
      email: z.string().nullable(),
      avatar: z.string().nullable(),
    })
    .optional(),
})
export type BusinessInquiry = z.infer<typeof businessInquirySchema>

export const attachDocumentsInputSchema = z.object({
  documents: z.array(businessDocumentSchema),
})
export type AttachDocumentsInput = z.infer<typeof attachDocumentsInputSchema>

export const updateInquiryStatusInputSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']),
})
export type UpdateInquiryStatusInput = z.infer<typeof updateInquiryStatusInputSchema>

export {
  adCampaignSchema,
  brandTeamMemberSchema,
  businessProfileSchema,
  discountSchema,
  serviceListingSchema,
}

// ── Team: member records and business roles ───────────────────────────────────

/**
 * `GET /business/:id/members` returns raw `BrandMember` rows. Since the RBAC migration the
 * row carries `roleId` (a `Role` record), not the legacy `role` enum that
 * `brandTeamMemberSchema` (entities) still declares. Resolve the role through
 * `GET /business/:id/roles` (`resolveMemberRole`). Verified against
 * `business.routes.ts` + `prisma/schema.prisma` (model BrandMember), backend origin/main
 * 2026-12-25. The business owner is not a BrandMember row.
 */
export const brandMemberRecordSchema = z.object({
  id: z.string(),
  businessId: z.string(),
  userId: z.string(),
  roleId: z.string().nullable().optional(),
  /** Only on the invite/PATCH responses (echoes the requested legacy slug). */
  role: z.unknown().optional(),
  invitedBy: z.string().nullable().optional(),
  joinedAt: z.string(),
  user: z.object({
    id: z.string(),
    name: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
    avatar: z.string().nullable().optional(),
  }),
})
export type BrandMemberRecord = z.infer<typeof brandMemberRecordSchema>

export const businessRolePermissionRefSchema = z.object({
  code: z.string(),
  name: z.string(),
  category: z.string().nullable().optional(),
})

/** One entry of `GET /business/:id/roles` (`RolesService.listBusinessRoles`). */
export const businessRoleSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  icon: z.string().nullable().optional(),
  priority: z.number().optional(),
  isSystem: z.boolean(),
  scope: z.string().optional(),
  scopeId: z.string().nullable().optional(),
  permissions: z.array(businessRolePermissionRefSchema).default([]),
  memberCount: z.number().default(0),
})
export type BusinessRole = z.infer<typeof businessRoleSchema>

export const businessRolesResponseSchema = z.object({
  roles: z.array(businessRoleSchema),
})

/** `GET /business/:id/roles/permissions` → Prisma `Permission` rows (scope BUSINESS). */
export const businessPermissionSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  category: z.string(),
})
export type BusinessPermission = z.infer<typeof businessPermissionSchema>

export const businessPermissionsResponseSchema = z.object({
  permissions: z.array(businessPermissionSchema),
})

export const businessRoleInputSchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(200).optional(),
  permissionCodes: z.array(z.string()).min(1),
})
export type BusinessRoleInput = z.infer<typeof businessRoleInputSchema>

/** Legacy system role slugs `POST /business/:id/members` accepts. */
export const INVITABLE_MEMBER_ROLES = ['ADMIN', 'MODERATOR', 'MEMBER'] as const

/**
 * Role shown for a member row: the role record when `roleId` resolves, otherwise null
 * (rendered as "—", never guessed).
 */
export function resolveMemberRole(
  member: Pick<BrandMemberRecord, 'roleId'>,
  roles: readonly BusinessRole[],
): BusinessRole | null {
  if (!member.roleId) return null
  return roles.find((r) => r.id === member.roleId) ?? null
}

// ── Marketplace listings owned by the business ───────────────────────────────

/**
 * `GET /business/:id/listings` → `{ items, pagination }` of raw `MarketplaceListing` rows
 * where `sellerId` is the business owner (no seller include, so not `listingSchema`).
 */
export const businessListingSchema = z.object({
  id: z.string(),
  title: z.string(),
  price: z.number(),
  currency: z.string().default('INR'),
  category: z.string().nullable().optional(),
  condition: z.string().nullable().optional(),
  images: z.array(z.string()).default([]),
  status: z.string(),
  locationLabel: z.string().nullable().optional(),
  featured: z.boolean().optional(),
  createdAt: z.string(),
})
export type BusinessListing = z.infer<typeof businessListingSchema>

export const businessListingsResponseSchema = z.object({
  items: z.array(businessListingSchema),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    totalPages: z.number(),
  }),
})
export type BusinessListingsResponse = z.infer<typeof businessListingsResponseSchema>

/** `POST /media/upload/business/:id?kind=logo|cover` → `{ media, imageUrl }`. */
export const businessImageUploadResponseSchema = z.object({
  imageUrl: z.string(),
  media: z.unknown().optional(),
})
export type BusinessImageUploadResponse = z.infer<
  typeof businessImageUploadResponseSchema
>
