/**
 * Admin ops: notification log, platform settings, branding, account recovery.
 *
 * Part of the split of the former single `features/admin/api.ts`. Import hooks from
 * `@/features/admin/api` (the barrel); add new endpoints to the module that owns the
 * domain, or to a new module next to it. See docs/web-redesign/07-foundation-api.md.
 */
import { adminApi } from '@/core/store/api/services'
import type {
  AdminRecoveryCase,
  AdminRecoveryDetail,
  AdminSettings,
  BrandingConfig,
} from '@/entities/admin/model'

import { ADMIN_ENDPOINTS } from '../endpoints'
import type {
  AdminNotificationsResponse,
  ApproveRecoveryInput,
  ApproveRecoveryResult,
  RecoveryFilters,
  RecoveryNoteInput,
} from '../schemas'

export const adminOpsApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getNotifications: build.query<
      AdminNotificationsResponse,
      {
        page?: number
        limit?: number
        userId?: string
        unreadOnly?: boolean
        type?: string
        search?: string
      } | void
    >({
      query: (filters) => ({ url: ADMIN_ENDPOINTS.notifications, params: filters ?? {} }),
      providesTags: [{ type: 'AdminNotification', id: 'LIST' }],
    }),

    getSettings: build.query<AdminSettings, void>({
      query: () => ({ url: ADMIN_ENDPOINTS.settings }),
      providesTags: [{ type: 'AdminStats', id: 'SETTINGS' }],
    }),

    updateSettings: build.mutation<AdminSettings, Partial<AdminSettings>>({
      query: (body) => ({ url: ADMIN_ENDPOINTS.settings, method: 'PATCH', body }),
      invalidatesTags: [{ type: 'AdminStats', id: 'SETTINGS' }],
    }),

    getBranding: build.query<BrandingConfig, void>({
      query: () => ({ url: ADMIN_ENDPOINTS.branding }),
      providesTags: [{ type: 'AdminBranding', id: 'CURRENT' }],
    }),

    updateBranding: build.mutation<BrandingConfig, Partial<BrandingConfig>>({
      query: (body) => ({ url: ADMIN_ENDPOINTS.branding, method: 'PUT', body }),
      invalidatesTags: [{ type: 'AdminBranding', id: 'CURRENT' }],
    }),

    uploadBrandAsset: build.mutation<
      { url: string; secureUrl: string; publicId: string },
      { file: string; type: string }
    >({
      query: (body) => ({ url: ADMIN_ENDPOINTS.brandingUpload, method: 'POST', body }),
    }),

    sendBrandTestEmail: build.mutation<
      { recipient: string; sentAt: string },
      { to?: string } | void
    >({
      query: (body) => ({
        url: ADMIN_ENDPOINTS.brandingTestEmail,
        method: 'POST',
        body: body ?? {},
      }),
    }),

    getRecoveries: build.query<AdminRecoveryCase[], RecoveryFilters | void>({
      query: (filters) => ({ url: ADMIN_ENDPOINTS.recoveries, params: filters ?? {} }),
      providesTags: [{ type: 'AdminRecovery', id: 'LIST' }],
    }),

    getRecovery: build.query<AdminRecoveryDetail, string>({
      query: (id) => ({ url: ADMIN_ENDPOINTS.recovery(id) }),
      providesTags: (_r, _e, id) => [{ type: 'AdminRecovery', id }],
    }),

    requestRecoveryInfo: build.mutation<void, { id: string } & RecoveryNoteInput>({
      query: ({ id, ...body }) => ({
        url: ADMIN_ENDPOINTS.recoveryRequestInfo(id),
        method: 'POST',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'AdminRecovery', id: 'LIST' },
        { type: 'AdminRecovery', id },
      ],
    }),

    rejectRecovery: build.mutation<void, { id: string } & RecoveryNoteInput>({
      query: ({ id, ...body }) => ({
        url: ADMIN_ENDPOINTS.recoveryReject(id),
        method: 'POST',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'AdminRecovery', id: 'LIST' },
        { type: 'AdminRecovery', id },
      ],
    }),

    approveRecovery: build.mutation<
      ApproveRecoveryResult,
      { id: string } & ApproveRecoveryInput
    >({
      query: ({ id, ...body }) => ({
        url: ADMIN_ENDPOINTS.recoveryApprove(id),
        method: 'POST',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'AdminRecovery', id: 'LIST' },
        { type: 'AdminRecovery', id },
      ],
    }),
  }),
})

export const {
  useGetNotificationsQuery,
  useGetSettingsQuery,
  useUpdateSettingsMutation,
  useGetBrandingQuery,
  useUpdateBrandingMutation,
  useUploadBrandAssetMutation,
  useSendBrandTestEmailMutation,
  useGetRecoveriesQuery,
  useGetRecoveryQuery,
  useRequestRecoveryInfoMutation,
  useRejectRecoveryMutation,
  useApproveRecoveryMutation,
} = adminOpsApi
