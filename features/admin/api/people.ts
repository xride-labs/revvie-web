/**
 * Admin people: dashboard stats, users, admin roles + permissions (RBAC).
 *
 * Part of the split of the former single `features/admin/api.ts`. Import hooks from
 * `@/features/admin/api` (the barrel); add new endpoints to the module that owns the
 * domain, or to a new module next to it. See docs/web-redesign/07-foundation-api.md.
 */
import { adminApi } from '@/core/store/api/services'
import type {
  AdminStats,
  AdminUserDetails,
  AdminUserRecord,
  AdminWeeklyActivity,
} from '@/entities/admin/model'

import { ADMIN_ENDPOINTS } from '../endpoints'
import type {
  AdminPermissionsResponse,
  AdminRolesResponse,
  AdminUsersResponse,
  CreateAdminRoleInput,
  CreateAdminUserInput,
  UpdateAdminRoleInput,
  UpdateAdminUserInput,
  UserFilters,
} from '../schemas'

export const adminPeopleApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getStats: build.query<AdminStats, void>({
      query: () => ({ url: ADMIN_ENDPOINTS.stats }),
      providesTags: [{ type: 'AdminStats', id: 'DASHBOARD' }],
    }),

    getWeeklyActivity: build.query<AdminWeeklyActivity, number | void>({
      query: (days) => ({
        url: ADMIN_ENDPOINTS.weeklyActivity,
        params: { days: days ?? 7 },
      }),
      providesTags: [{ type: 'AdminStats', id: 'WEEKLY' }],
    }),

    getUsers: build.query<AdminUsersResponse, UserFilters | void>({
      query: (filters) => ({ url: ADMIN_ENDPOINTS.users, params: filters ?? {} }),
      providesTags: [{ type: 'AdminUser', id: 'LIST' }],
    }),

    getUserById: build.query<AdminUserDetails, string>({
      query: (userId) => ({ url: ADMIN_ENDPOINTS.user(userId) }),
      providesTags: (_r, _e, userId) => [{ type: 'AdminUser', id: userId }],
    }),

    createUser: build.mutation<AdminUserRecord, CreateAdminUserInput>({
      query: (body) => ({ url: ADMIN_ENDPOINTS.users, method: 'POST', body }),
      invalidatesTags: [{ type: 'AdminUser', id: 'LIST' }],
    }),

    updateUser: build.mutation<
      AdminUserRecord,
      { userId: string; data: UpdateAdminUserInput }
    >({
      query: ({ userId, data }) => ({
        url: ADMIN_ENDPOINTS.user(userId),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_r, _e, { userId }) => [
        { type: 'AdminUser', id: userId },
        { type: 'AdminUser', id: 'LIST' },
      ],
    }),

    updateUserRole: build.mutation<void, { userId: string; role: string }>({
      query: ({ userId, role }) => ({
        url: ADMIN_ENDPOINTS.userRole(userId),
        method: 'PATCH',
        body: { role },
      }),
      invalidatesTags: (_r, _e, { userId }) => [
        { type: 'AdminUser', id: userId },
        { type: 'AdminUser', id: 'LIST' },
      ],
    }),

    updateUserStatus: build.mutation<void, { userId: string; status: string }>({
      query: ({ userId, status }) => ({
        url: ADMIN_ENDPOINTS.userStatus(userId),
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: (_r, _e, { userId }) => [
        { type: 'AdminUser', id: userId },
        { type: 'AdminUser', id: 'LIST' },
      ],
    }),

    deleteUser: build.mutation<void, string>({
      query: (userId) => ({ url: ADMIN_ENDPOINTS.user(userId), method: 'DELETE' }),
      invalidatesTags: [{ type: 'AdminUser', id: 'LIST' }],
    }),

    getAdminRoles: build.query<AdminRolesResponse, void>({
      query: () => ({ url: ADMIN_ENDPOINTS.roles }),
      providesTags: [{ type: 'AdminRole', id: 'LIST' }],
    }),

    getAdminPermissions: build.query<AdminPermissionsResponse, void>({
      query: () => ({ url: ADMIN_ENDPOINTS.permissions }),
    }),

    createAdminRole: build.mutation<{ role: unknown }, CreateAdminRoleInput>({
      query: (body) => ({ url: ADMIN_ENDPOINTS.roles, method: 'POST', body }),
      invalidatesTags: [{ type: 'AdminRole', id: 'LIST' }],
    }),

    updateAdminRole: build.mutation<
      { role: unknown },
      { roleId: string; data: UpdateAdminRoleInput }
    >({
      query: ({ roleId, data }) => ({
        url: ADMIN_ENDPOINTS.role(roleId),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: [{ type: 'AdminRole', id: 'LIST' }],
    }),

    deleteAdminRole: build.mutation<void, string>({
      query: (roleId) => ({ url: ADMIN_ENDPOINTS.role(roleId), method: 'DELETE' }),
      invalidatesTags: [{ type: 'AdminRole', id: 'LIST' }],
    }),

    assignUserRoles: build.mutation<unknown, { userId: string; roleSlugs: string[] }>({
      query: ({ userId, roleSlugs }) => ({
        url: ADMIN_ENDPOINTS.userRoles(userId),
        method: 'POST',
        body: { roleSlugs },
      }),
      invalidatesTags: [
        { type: 'AdminRole', id: 'LIST' },
        { type: 'AdminUser', id: 'LIST' },
      ],
    }),
  }),
})

export const {
  useGetStatsQuery,
  useGetWeeklyActivityQuery,
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useUpdateUserRoleMutation,
  useUpdateUserStatusMutation,
  useDeleteUserMutation,
  useGetAdminRolesQuery,
  useGetAdminPermissionsQuery,
  useCreateAdminRoleMutation,
  useUpdateAdminRoleMutation,
  useDeleteAdminRoleMutation,
  useAssignUserRolesMutation,
} = adminPeopleApi
