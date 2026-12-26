/**
 * Admin content moderation, stage 2: featured toggles (rides, clubs, events), club
 * un-verify, the admin events list, business detail/edit, ad campaign lifecycle (edit, pause,
 * resume, delete), discount edit, and a bulk action that refreshes every queue it touches.
 *
 * Every endpoint here exists in the backend (`src/routes/admin/admin.routes.ts`,
 * `admin.commerce.routes.ts`, `src/routes/event/event.routes.ts`). Not re-exported from the
 * foundation-owned barrel: import from `@/features/admin/api/moderation`.
 */
import { adminApi } from '@/core/store/api/services'
import type {
  AdminAdCampaign,
  AdminClubRecord,
  AdminDiscount,
  AdminListingRecord,
  AdminRideRecord,
  PendingBusiness,
} from '@/entities/admin/model'

import { ADMIN_ENDPOINTS } from '../endpoints'
import type { BulkActionRequest, BulkActionResult } from '../schemas'

// ── Wire shapes the shared entity schemas don't declare ─────────────────────────────────
// The admin list endpoints return the full Prisma rows, so `isFeatured` is on the wire even
// though `entities/admin/model.ts` (foundation-owned) doesn't list it.

export type AdminRideRow = AdminRideRecord & { isFeatured?: boolean }
export type AdminClubRow = AdminClubRecord & { isFeatured?: boolean }
export type AdminListingRow = AdminListingRecord & { locationLabel?: string | null }

export interface AdminEventRow {
  id: string
  title: string
  description?: string | null
  location?: string | null
  scheduledAt: string
  status: string
  isFeatured: boolean
  visibility?: string | null
  category?: string | null
  bannerImage?: string | null
  participantCount?: number
  club?: { id: string; name: string } | null
  creator?: { id: string; name: string | null } | null
}

export interface AdminEventsPage {
  items: AdminEventRow[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export interface AdminEventsArgs {
  timeframe: 'upcoming' | 'past'
  page?: number
  limit?: number
  search?: string
  featuredOnly?: boolean
}

interface RawEventsResponse {
  events?: AdminEventRow[]
  total?: number
  page?: number
  totalPages?: number
}

/** `GET /events` answers `{events,total,page,totalPages}`; tables want `{items,pagination}`. */
export function toEventsPage(
  raw: RawEventsResponse | undefined,
  limit: number,
): AdminEventsPage {
  const items = Array.isArray(raw?.events) ? raw.events : []
  const total = typeof raw?.total === 'number' ? raw.total : items.length
  return {
    items,
    pagination: {
      page: raw?.page ?? 1,
      limit,
      total,
      totalPages: raw?.totalPages ?? Math.max(1, Math.ceil(total / limit)),
    },
  }
}

/** `GET /admin/businesses/:id`: the profile plus its campaigns and discounts. */
export type AdminBusinessDetail = PendingBusiness & {
  tagline?: string | null
  description?: string | null
  phone?: string | null
  email?: string | null
  websiteUrl?: string | null
  addressLine1?: string | null
  addressLine2?: string | null
  pricingTier?: string | null
  brandTier?: string | null
  onboardingCompleted?: boolean
  updatedAt?: string
  campaigns?: Omit<AdminAdCampaign, 'business'>[]
  discounts?: Omit<AdminDiscount, 'business'>[]
}

/** Fields `PATCH /admin/businesses/:id` accepts that the admin form edits. */
export interface AdminBusinessUpdate {
  displayName?: string
  tagline?: string | null
  description?: string | null
  phone?: string | null
  email?: string | null
  websiteUrl?: string | null
  city?: string | null
  region?: string | null
  country?: string | null
}

/** `PATCH /admin/ad-campaigns/:id` (subset the admin form edits, plus `status` for resume). */
export interface AdCampaignUpdate {
  title?: string
  ctaLabel?: string
  ctaUrl?: string | null
  startsAt?: string
  endsAt?: string
  budgetPaise?: number
  impressionCap?: number | null
  reviewNotes?: string | null
  status?: 'ACTIVE'
}

/** `PATCH /admin/discounts/:id` (subset the admin form edits). */
export interface DiscountUpdate {
  title?: string
  description?: string | null
  code?: string | null
  percentOff?: number | null
  amountOffPaise?: number | null
  validFrom?: string
  validUntil?: string
  isFeatured?: boolean
}

const BUSINESS_TAGS = [
  { type: 'AdminApproval' as const, id: 'BUSINESSES' },
  { type: 'AdminBusiness' as const, id: 'LIST' },
]
const CAMPAIGN_TAGS = [
  { type: 'AdminApproval' as const, id: 'AD_CAMPAIGNS' },
  { type: 'AdminCampaign' as const, id: 'LIST' },
  { type: 'AdminBusiness' as const, id: 'DETAIL' },
]
const DISCOUNT_TAGS = [
  { type: 'AdminApproval' as const, id: 'DISCOUNTS' },
  { type: 'AdminDiscount' as const, id: 'LIST' },
  { type: 'AdminBusiness' as const, id: 'DETAIL' },
]

export const adminModerationApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    // ── Featured toggles ───────────────────────────────────────────────────────────────
    setRideFeatured: build.mutation<void, { id: string; isFeatured: boolean }>({
      query: ({ id, isFeatured }) => ({
        url: ADMIN_ENDPOINTS.rideFeatured(id),
        method: 'PATCH',
        body: { isFeatured },
      }),
      invalidatesTags: [{ type: 'AdminRide', id: 'LIST' }],
    }),
    setClubFeatured: build.mutation<void, { id: string; isFeatured: boolean }>({
      query: ({ id, isFeatured }) => ({
        url: ADMIN_ENDPOINTS.clubFeatured(id),
        method: 'PATCH',
        body: { isFeatured },
      }),
      invalidatesTags: [{ type: 'AdminClub', id: 'LIST' }],
    }),
    setEventFeatured: build.mutation<void, { id: string; isFeatured: boolean }>({
      query: ({ id, isFeatured }) => ({
        url: ADMIN_ENDPOINTS.eventFeatured(id),
        method: 'PATCH',
        body: { isFeatured },
      }),
      invalidatesTags: [{ type: 'AdminEvent', id: 'LIST' }],
    }),

    /** `PATCH /admin/clubs/:id/verify` with an explicit flag, so a badge can be taken back. */
    setClubVerified: build.mutation<void, { id: string; verified: boolean }>({
      query: ({ id, verified }) => ({
        url: ADMIN_ENDPOINTS.clubVerify(id),
        method: 'PATCH',
        body: { verified },
      }),
      invalidatesTags: [
        { type: 'AdminClub', id: 'LIST' },
        { type: 'AdminApproval', id: 'ALL' },
      ],
    }),

    // ── Events (no admin list exists; the signed-in feed is the source) ─────────────────
    getAdminEvents: build.query<AdminEventsPage, AdminEventsArgs>({
      query: ({ timeframe, page = 1, limit = 20, search, featuredOnly }) => ({
        url: ADMIN_ENDPOINTS.events,
        params: {
          timeframe,
          page,
          limit,
          ...(search ? { search } : {}),
          ...(featuredOnly ? { filter: 'featured' } : {}),
        },
      }),
      transformResponse: (raw: RawEventsResponse, _meta, arg) =>
        toEventsPage(raw, arg.limit ?? 20),
      providesTags: [{ type: 'AdminEvent', id: 'LIST' }],
    }),

    // ── Businesses ──────────────────────────────────────────────────────────────────────
    getAdminBusiness: build.query<AdminBusinessDetail, string>({
      query: (id) => ({ url: ADMIN_ENDPOINTS.business(id) }),
      providesTags: (_r, _e, id) => [
        { type: 'AdminBusiness', id },
        { type: 'AdminBusiness', id: 'DETAIL' },
        { type: 'AdminApproval', id: 'BUSINESSES' },
      ],
    }),
    updateAdminBusiness: build.mutation<void, { id: string; data: AdminBusinessUpdate }>({
      query: ({ id, data }) => ({
        url: ADMIN_ENDPOINTS.business(id),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        ...BUSINESS_TAGS,
        { type: 'AdminBusiness', id },
      ],
    }),

    // ── Ad campaigns ────────────────────────────────────────────────────────────────────
    updateAdCampaign: build.mutation<void, { id: string; data: AdCampaignUpdate }>({
      query: ({ id, data }) => ({
        url: ADMIN_ENDPOINTS.adCampaign(id),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: CAMPAIGN_TAGS,
    }),
    pauseAdCampaign: build.mutation<void, string>({
      query: (id) => ({ url: ADMIN_ENDPOINTS.adCampaignPause(id), method: 'POST' }),
      invalidatesTags: CAMPAIGN_TAGS,
    }),
    deleteAdCampaign: build.mutation<void, string>({
      query: (id) => ({ url: ADMIN_ENDPOINTS.adCampaign(id), method: 'DELETE' }),
      invalidatesTags: CAMPAIGN_TAGS,
    }),

    // ── Discounts ───────────────────────────────────────────────────────────────────────
    updateAdminDiscount: build.mutation<void, { id: string; data: DiscountUpdate }>({
      query: ({ id, data }) => ({
        url: ADMIN_ENDPOINTS.discount(id),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: DISCOUNT_TAGS,
    }),
    removeAdminDiscount: build.mutation<void, string>({
      query: (id) => ({ url: ADMIN_ENDPOINTS.discount(id), method: 'DELETE' }),
      invalidatesTags: DISCOUNT_TAGS,
    }),

    /**
     * `POST /admin/bulk/action`. Unlike the per-module bulk routes (which answer `{updated}`),
     * this one returns `{processed, failed}`. Refreshes every queue a bulk action can touch.
     */
    moderationBulkAction: build.mutation<BulkActionResult, BulkActionRequest>({
      query: (body) => ({ url: ADMIN_ENDPOINTS.bulkAction, method: 'POST', body }),
      invalidatesTags: [
        { type: 'AdminApproval', id: 'ALL' },
        { type: 'AdminApproval', id: 'BUSINESSES' },
        { type: 'AdminApproval', id: 'AD_CAMPAIGNS' },
        { type: 'AdminClub', id: 'LIST' },
        { type: 'AdminCampaign', id: 'LIST' },
        { type: 'AdminBusiness', id: 'DETAIL' },
      ],
    }),
  }),
})

export const {
  useSetRideFeaturedMutation,
  useSetClubFeaturedMutation,
  useSetEventFeaturedMutation,
  useSetClubVerifiedMutation,
  useGetAdminEventsQuery,
  useGetAdminBusinessQuery,
  useUpdateAdminBusinessMutation,
  useUpdateAdCampaignMutation,
  usePauseAdCampaignMutation,
  useDeleteAdCampaignMutation,
  useUpdateAdminDiscountMutation,
  useRemoveAdminDiscountMutation,
  useModerationBulkActionMutation,
} = adminModerationApi
