import { accountApi } from '@/core/store/api/services'

import { ACCOUNT_ENDPOINTS } from './endpoints'
import { applyPreferencePatch } from './privacy-modes'
import {
  emergencyContactListSchema,
  emergencyContactSchema,
  preferencesEnvelopeSchema,
  type AccountPreferences,
  type EmergencyContact,
  type EmergencyContactInput,
  type PreferencePatch,
} from './schemas'

const CONTACTS_TAG = { type: 'Account', id: 'EMERGENCY_CONTACTS' } as const
const PREFS_TAG = { type: 'AccountPreferences', id: 'ME' } as const

export const accountApiSlice = accountApi.injectEndpoints({
  endpoints: (build) => ({
    getAccountPreferences: build.query<AccountPreferences, void>({
      query: () => ({ url: ACCOUNT_ENDPOINTS.preferences }),
      transformResponse: (raw: unknown) => preferencesEnvelopeSchema.parse(raw).preferences,
      providesTags: [PREFS_TAG],
    }),

    /**
     * Saves one or more preferences. The cache flips immediately (switches feel instant) and
     * is replaced by the server's answer, which carries the recomputed privacy mode. A failure
     * rolls the switch back.
     */
    updateAccountPreferences: build.mutation<AccountPreferences, PreferencePatch>({
      query: (body) => ({ url: ACCOUNT_ENDPOINTS.preferences, method: 'PATCH', body }),
      transformResponse: (raw: unknown) => preferencesEnvelopeSchema.parse(raw).preferences,
      async onQueryStarted(patch, { dispatch, queryFulfilled }) {
        const optimistic = dispatch(
          accountApiSlice.util.updateQueryData('getAccountPreferences', undefined, (draft) => {
            Object.assign(draft, applyPreferencePatch({ ...draft }, patch))
          }),
        )
        try {
          const { data } = await queryFulfilled
          dispatch(
            accountApiSlice.util.upsertQueryData('getAccountPreferences', undefined, data),
          )
        } catch {
          optimistic.undo()
        }
      },
    }),

    getEmergencyContacts: build.query<EmergencyContact[], void>({
      query: () => ({ url: ACCOUNT_ENDPOINTS.emergencyContacts }),
      transformResponse: (raw: unknown) => emergencyContactListSchema.parse(raw).items,
      providesTags: [CONTACTS_TAG],
    }),

    createEmergencyContact: build.mutation<EmergencyContact, EmergencyContactInput>({
      query: (body) => ({ url: ACCOUNT_ENDPOINTS.emergencyContacts, method: 'POST', body }),
      transformResponse: (raw: unknown) =>
        emergencyContactSchema.parse((raw as { contact: unknown }).contact),
      invalidatesTags: [CONTACTS_TAG],
    }),

    updateEmergencyContact: build.mutation<
      EmergencyContact,
      { id: string; data: Partial<EmergencyContactInput> }
    >({
      query: ({ id, data }) => ({
        url: ACCOUNT_ENDPOINTS.emergencyContact(id),
        method: 'PATCH',
        body: data,
      }),
      transformResponse: (raw: unknown) =>
        emergencyContactSchema.parse((raw as { contact: unknown }).contact),
      invalidatesTags: [CONTACTS_TAG],
    }),

    deleteEmergencyContact: build.mutation<void, string>({
      query: (id) => ({ url: ACCOUNT_ENDPOINTS.emergencyContact(id), method: 'DELETE' }),
      invalidatesTags: [CONTACTS_TAG],
    }),

    /** On demand only (a mutation, so the export is never fetched in the background). */
    exportAccountData: build.mutation<unknown, void>({
      query: () => ({ url: ACCOUNT_ENDPOINTS.export, method: 'GET' }),
    }),

    deleteAccount: build.mutation<void, void>({
      query: () => ({ url: ACCOUNT_ENDPOINTS.me, method: 'DELETE' }),
    }),
  }),
})

export const {
  useGetAccountPreferencesQuery,
  useUpdateAccountPreferencesMutation,
  useGetEmergencyContactsQuery,
  useCreateEmergencyContactMutation,
  useUpdateEmergencyContactMutation,
  useDeleteEmergencyContactMutation,
  useExportAccountDataMutation,
  useDeleteAccountMutation,
} = accountApiSlice
