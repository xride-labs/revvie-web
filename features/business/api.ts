import { businessApi } from '@/core/store/api/services'
import type {
  AdCampaign,
  BrandProduct,
  BusinessDetails,
  BusinessProfile,
  CampaignStats,
  Discount,
  ServiceListing,
} from '@/entities/business/model'

import { BUSINESS_ENDPOINTS } from './endpoints'
import type {
  AttachDocumentsInput,
  BillingStatus,
  BrandMemberRecord,
  BusinessImageUploadResponse,
  BusinessListingsResponse,
  BusinessPermission,
  BusinessRole,
  BusinessRoleInput,
  BusinessAnalytics,
  BusinessInquiry,
  CreateBrandProductInput,
  CreateBusinessInput,
  CreateCampaignInput,
  CreateDiscountInput,
  CreateServiceInput,
  InviteTeamMemberInput,
  MyBusinessesResponse,
  UpdateBrandProductInput,
  UpdateBusinessInput,
  UpdateCampaignInput,
  UpdateDiscountInput,
  UpdateInquiryStatusInput,
  UpdateServiceInput,
  UpdateTeamMemberRoleInput,
} from './schemas'

// businessApi has no dedicated tag types for these (foundation-owned createApi); scoped ids
// on existing types keep invalidation precise without touching services.ts.
const analyticsTag = (businessId: string) =>
  ({ type: 'Business', id: `analytics:${businessId}` }) as const
const inquiriesTag = (businessId: string) =>
  ({ type: 'Business', id: `inquiries:${businessId}` }) as const
const rolesTag = (businessId: string) =>
  ({ type: 'Member', id: `roles:${businessId}` }) as const
const listingsTag = (businessId: string) =>
  ({ type: 'Product', id: `listings:${businessId}` }) as const

export const businessApiSlice = businessApi.injectEndpoints({
  endpoints: (build) => ({
    getMyBusinesses: build.query<MyBusinessesResponse, void>({
      query: () => ({ url: BUSINESS_ENDPOINTS.mine }),
      providesTags: [{ type: 'BusinessList', id: 'MINE' }],
    }),

    getBusiness: build.query<BusinessDetails, string>({
      query: (id) => ({ url: BUSINESS_ENDPOINTS.detail(id) }),
      providesTags: (_r, _e, id) => [{ type: 'Business', id }],
    }),

    createBusiness: build.mutation<BusinessProfile, CreateBusinessInput>({
      query: (body) => ({ url: BUSINESS_ENDPOINTS.list, method: 'POST', body }),
      invalidatesTags: [{ type: 'BusinessList', id: 'MINE' }],
    }),

    updateBusiness: build.mutation<
      BusinessProfile,
      { id: string; data: UpdateBusinessInput }
    >({
      query: ({ id, data }) => ({
        url: BUSINESS_ENDPOINTS.detail(id),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Business', id },
        { type: 'BusinessList', id: 'MINE' },
      ],
    }),

    submitBusiness: build.mutation<BusinessProfile, string>({
      query: (id) => ({ url: BUSINESS_ENDPOINTS.submit(id), method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'Business', id },
        { type: 'BusinessList', id: 'MINE' },
      ],
    }),

    getCampaigns: build.query<AdCampaign[], string>({
      query: (businessId) => ({ url: BUSINESS_ENDPOINTS.campaigns(businessId) }),
      providesTags: (_r, _e, businessId) => [{ type: 'Campaign', id: businessId }],
    }),

    createCampaign: build.mutation<
      AdCampaign,
      { businessId: string; data: CreateCampaignInput }
    >({
      query: ({ businessId, data }) => ({
        url: BUSINESS_ENDPOINTS.campaigns(businessId),
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'Campaign', id: businessId },
        analyticsTag(businessId),
      ],
    }),

    updateCampaign: build.mutation<
      AdCampaign,
      { businessId: string; campaignId: string; data: UpdateCampaignInput }
    >({
      query: ({ businessId, campaignId, data }) => ({
        url: BUSINESS_ENDPOINTS.campaign(businessId, campaignId),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'Campaign', id: businessId },
        analyticsTag(businessId),
      ],
    }),

    deleteCampaign: build.mutation<void, { businessId: string; campaignId: string }>({
      query: ({ businessId, campaignId }) => ({
        url: BUSINESS_ENDPOINTS.campaign(businessId, campaignId),
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'Campaign', id: businessId },
        analyticsTag(businessId),
      ],
    }),

    uploadCampaignImage: build.mutation<
      { imageUrl: string },
      { businessId: string; file: string }
    >({
      query: ({ businessId, file }) => ({
        url: BUSINESS_ENDPOINTS.campaignImage(businessId),
        method: 'POST',
        body: { file },
      }),
    }),

    getCampaignStats: build.query<
      CampaignStats,
      { businessId: string; campaignId: string }
    >({
      query: ({ businessId, campaignId }) => ({
        url: BUSINESS_ENDPOINTS.campaignStats(businessId, campaignId),
      }),
      providesTags: (_r, _e, { businessId }) => [{ type: 'Campaign', id: businessId }],
    }),

    setCampaignRunning: build.mutation<
      AdCampaign,
      { businessId: string; campaignId: string; running: boolean }
    >({
      query: ({ businessId, campaignId, running }) => ({
        url: BUSINESS_ENDPOINTS.campaignRunning(
          businessId,
          campaignId,
          running ? 'resume' : 'pause',
        ),
        method: 'POST',
      }),
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'Campaign', id: businessId }],
    }),

    getDiscounts: build.query<Discount[], string>({
      query: (businessId) => ({ url: BUSINESS_ENDPOINTS.discounts(businessId) }),
      providesTags: (_r, _e, businessId) => [{ type: 'Discount', id: businessId }],
    }),

    createDiscount: build.mutation<
      Discount,
      { businessId: string; data: CreateDiscountInput }
    >({
      query: ({ businessId, data }) => ({
        url: BUSINESS_ENDPOINTS.discounts(businessId),
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'Discount', id: businessId },
        analyticsTag(businessId),
      ],
    }),

    updateDiscount: build.mutation<
      Discount,
      { businessId: string; discountId: string; data: UpdateDiscountInput }
    >({
      query: ({ businessId, discountId, data }) => ({
        url: BUSINESS_ENDPOINTS.discount(businessId, discountId),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'Discount', id: businessId },
        analyticsTag(businessId),
      ],
    }),

    deleteDiscount: build.mutation<void, { businessId: string; discountId: string }>({
      query: ({ businessId, discountId }) => ({
        url: BUSINESS_ENDPOINTS.discount(businessId, discountId),
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'Discount', id: businessId },
        analyticsTag(businessId),
      ],
    }),

    getTeamMembers: build.query<BrandMemberRecord[], string>({
      query: (businessId) => ({ url: BUSINESS_ENDPOINTS.members(businessId) }),
      providesTags: (_r, _e, businessId) => [{ type: 'Member', id: businessId }],
    }),

    inviteTeamMember: build.mutation<
      BrandMemberRecord,
      { businessId: string; data: InviteTeamMemberInput }
    >({
      query: ({ businessId, data }) => ({
        url: BUSINESS_ENDPOINTS.members(businessId),
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'Member', id: businessId },
        rolesTag(businessId),
      ],
    }),

    updateTeamMemberRole: build.mutation<
      BrandMemberRecord,
      { businessId: string; userId: string; data: UpdateTeamMemberRoleInput }
    >({
      query: ({ businessId, userId, data }) => ({
        url: BUSINESS_ENDPOINTS.memberRole(businessId, userId),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'Member', id: businessId },
        rolesTag(businessId),
      ],
    }),

    removeTeamMember: build.mutation<void, { businessId: string; userId: string }>({
      query: ({ businessId, userId }) => ({
        url: BUSINESS_ENDPOINTS.member(businessId, userId),
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'Member', id: businessId },
        rolesTag(businessId),
      ],
    }),

    getServices: build.query<ServiceListing[], string>({
      query: (businessId) => ({ url: BUSINESS_ENDPOINTS.services(businessId) }),
      providesTags: (_r, _e, businessId) => [{ type: 'Service', id: businessId }],
    }),

    createService: build.mutation<
      ServiceListing,
      { businessId: string; data: CreateServiceInput }
    >({
      query: ({ businessId, data }) => ({
        url: BUSINESS_ENDPOINTS.services(businessId),
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'Service', id: businessId }],
    }),

    updateService: build.mutation<
      ServiceListing,
      { businessId: string; serviceId: string; data: UpdateServiceInput }
    >({
      query: ({ businessId, serviceId, data }) => ({
        url: BUSINESS_ENDPOINTS.service(businessId, serviceId),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'Service', id: businessId }],
    }),

    deleteService: build.mutation<void, { businessId: string; serviceId: string }>({
      query: ({ businessId, serviceId }) => ({
        url: BUSINESS_ENDPOINTS.service(businessId, serviceId),
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'Service', id: businessId }],
    }),

    getBrandProducts: build.query<BrandProduct[], string>({
      query: (businessId) => ({ url: BUSINESS_ENDPOINTS.products(businessId) }),
      providesTags: (_r, _e, businessId) => [{ type: 'Product', id: businessId }],
    }),

    createBrandProduct: build.mutation<
      BrandProduct,
      { businessId: string; data: CreateBrandProductInput }
    >({
      query: ({ businessId, data }) => ({
        url: BUSINESS_ENDPOINTS.products(businessId),
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'Product', id: businessId }],
    }),

    updateBrandProduct: build.mutation<
      BrandProduct,
      { businessId: string; productId: string; data: UpdateBrandProductInput }
    >({
      query: ({ businessId, productId, data }) => ({
        url: BUSINESS_ENDPOINTS.product(businessId, productId),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'Product', id: businessId }],
    }),

    deleteBrandProduct: build.mutation<void, { businessId: string; productId: string }>({
      query: ({ businessId, productId }) => ({
        url: BUSINESS_ENDPOINTS.product(businessId, productId),
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'Product', id: businessId }],
    }),

    getBusinessAnalytics: build.query<BusinessAnalytics, string>({
      query: (businessId) => ({ url: BUSINESS_ENDPOINTS.analytics(businessId) }),
      providesTags: (_r, _e, businessId) => [analyticsTag(businessId)],
    }),

    getBillingStatus: build.query<BillingStatus, string>({
      query: (businessId) => ({ url: BUSINESS_ENDPOINTS.billingStatus(businessId) }),
      providesTags: (_r, _e, businessId) => [{ type: 'Billing', id: businessId }],
    }),

    createBillingCheckout: build.mutation<
      { checkoutUrl: string },
      { businessId: string; returnUrl?: string; cancelUrl?: string }
    >({
      query: ({ businessId, returnUrl, cancelUrl }) => ({
        url: BUSINESS_ENDPOINTS.billingCheckout,
        method: 'POST',
        body: { businessId, returnUrl, cancelUrl },
      }),
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'Billing', id: businessId }],
    }),

    attachDocuments: build.mutation<
      BusinessProfile,
      { id: string; data: AttachDocumentsInput }
    >({
      query: ({ id, data }) => ({
        url: BUSINESS_ENDPOINTS.documents(id),
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Business', id },
        { type: 'BusinessList', id: 'MINE' },
      ],
    }),

    getBusinessInquiries: build.query<BusinessInquiry[], string>({
      query: (id) => ({ url: BUSINESS_ENDPOINTS.inquiries(id) }),
      providesTags: (_r, _e, id) => [inquiriesTag(id)],
    }),

    updateInquiryStatus: build.mutation<
      BusinessInquiry,
      { businessId: string; inquiryId: string; data: UpdateInquiryStatusInput }
    >({
      query: ({ businessId, inquiryId, data }) => ({
        url: BUSINESS_ENDPOINTS.inquiry(businessId, inquiryId),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [inquiriesTag(businessId)],
    }),

    // ── Listings posted by the business owner (G-B4) ───────────────────────────
    getBusinessListings: build.query<
      BusinessListingsResponse,
      { businessId: string; page?: number; limit?: number }
    >({
      query: ({ businessId, page = 1, limit = 20 }) => ({
        url: BUSINESS_ENDPOINTS.listings(businessId),
        params: { page, limit },
      }),
      providesTags: (_r, _e, { businessId }) => [listingsTag(businessId)],
    }),

    // ── Logo / cover through the dedicated endpoint (G-B3) ─────────────────────
    uploadBusinessBrandImage: build.mutation<
      BusinessImageUploadResponse,
      { businessId: string; file: string; kind: 'logo' | 'cover' }
    >({
      query: ({ businessId, file, kind }) => ({
        url: BUSINESS_ENDPOINTS.brandImage(businessId),
        method: 'POST',
        params: { kind },
        body: { file },
      }),
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'Business', id: businessId },
        { type: 'BusinessList', id: 'MINE' },
      ],
    }),

    // ── Business roles (G-B2) ──────────────────────────────────────────────────
    getBusinessRoles: build.query<BusinessRole[], string>({
      query: (businessId) => ({ url: BUSINESS_ENDPOINTS.roles(businessId) }),
      transformResponse: (res: { roles?: BusinessRole[] }) => res?.roles ?? [],
      providesTags: (_r, _e, businessId) => [rolesTag(businessId)],
    }),

    getBusinessRolePermissions: build.query<BusinessPermission[], string>({
      query: (businessId) => ({ url: BUSINESS_ENDPOINTS.rolePermissions(businessId) }),
      transformResponse: (res: { permissions?: BusinessPermission[] }) =>
        res?.permissions ?? [],
    }),

    createBusinessRole: build.mutation<
      unknown,
      { businessId: string; data: BusinessRoleInput }
    >({
      query: ({ businessId, data }) => ({
        url: BUSINESS_ENDPOINTS.roles(businessId),
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [rolesTag(businessId)],
    }),

    updateBusinessRole: build.mutation<
      unknown,
      { businessId: string; roleId: string; data: BusinessRoleInput }
    >({
      query: ({ businessId, roleId, data }) => ({
        url: BUSINESS_ENDPOINTS.role(businessId, roleId),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_r, _e, { businessId }) => [rolesTag(businessId)],
    }),

    deleteBusinessRole: build.mutation<void, { businessId: string; roleId: string }>({
      query: ({ businessId, roleId }) => ({
        url: BUSINESS_ENDPOINTS.role(businessId, roleId),
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { businessId }) => [
        rolesTag(businessId),
        { type: 'Member', id: businessId },
      ],
    }),

    /** Assign any system or custom role by id (`business:manage_roles`). */
    assignBusinessMemberRole: build.mutation<
      unknown,
      { businessId: string; userId: string; roleId: string }
    >({
      query: ({ businessId, userId, roleId }) => ({
        url: BUSINESS_ENDPOINTS.memberRole(businessId, userId),
        method: 'POST',
        body: { roleId },
      }),
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'Member', id: businessId },
        rolesTag(businessId),
      ],
    }),
  }),
})

export const {
  useGetMyBusinessesQuery,
  useLazyGetMyBusinessesQuery,
  useGetBusinessQuery,
  useCreateBusinessMutation,
  useUpdateBusinessMutation,
  useSubmitBusinessMutation,
  useGetCampaignsQuery,
  useCreateCampaignMutation,
  useUpdateCampaignMutation,
  useDeleteCampaignMutation,
  useUploadCampaignImageMutation,
  useGetCampaignStatsQuery,
  useSetCampaignRunningMutation,
  useGetDiscountsQuery,
  useCreateDiscountMutation,
  useUpdateDiscountMutation,
  useDeleteDiscountMutation,
  useGetTeamMembersQuery,
  useInviteTeamMemberMutation,
  useUpdateTeamMemberRoleMutation,
  useRemoveTeamMemberMutation,
  useGetServicesQuery,
  useCreateServiceMutation,
  useUpdateServiceMutation,
  useDeleteServiceMutation,
  useGetBrandProductsQuery,
  useCreateBrandProductMutation,
  useUpdateBrandProductMutation,
  useDeleteBrandProductMutation,
  useGetBusinessAnalyticsQuery,
  useGetBillingStatusQuery,
  useCreateBillingCheckoutMutation,
  useAttachDocumentsMutation,
  useGetBusinessInquiriesQuery,
  useUpdateInquiryStatusMutation,
  useGetBusinessListingsQuery,
  useUploadBusinessBrandImageMutation,
  useGetBusinessRolesQuery,
  useGetBusinessRolePermissionsQuery,
  useCreateBusinessRoleMutation,
  useUpdateBusinessRoleMutation,
  useDeleteBusinessRoleMutation,
  useAssignBusinessMemberRoleMutation,
} = businessApiSlice
