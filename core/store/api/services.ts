import { createApi } from '@reduxjs/toolkit/query/react'

import { axiosBaseQuery } from './axios-base-query'

/**
 * One `createApi` per backend domain.
 *
 * Endpoints are injected from `features/<domain>/api.ts` with `injectEndpoints`, so this
 * module stays a thin registry and adding a feature never edits the store. Tag types are
 * declared up front because `injectEndpoints` cannot add new ones.
 */

export const clubsApi = createApi({
  reducerPath: 'clubsApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Club', 'ClubList', 'ClubMember'],
  endpoints: () => ({}),
})

export const ridesApi = createApi({
  reducerPath: 'ridesApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Ride', 'RideList', 'RideParticipant'],
  endpoints: () => ({}),
})

export const marketplaceApi = createApi({
  reducerPath: 'marketplaceApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Listing', 'ListingList', 'SavedListing'],
  endpoints: () => ({}),
})

export const feedApi = createApi({
  reducerPath: 'feedApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Post', 'Feed'],
  endpoints: () => ({}),
})

export const userApi = createApi({
  reducerPath: 'userApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Profile', 'Bike', 'Follower', 'Following', 'Block'],
  endpoints: () => ({}),
})

export const businessApi = createApi({
  reducerPath: 'businessApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: [
    'Business',
    'BusinessList',
    'Campaign',
    'Discount',
    'Product',
    'Member',
    'Service',
    'Billing',
  ],
  endpoints: () => ({}),
})

export const mediaApi = createApi({
  reducerPath: 'mediaApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: [],
  endpoints: () => ({}),
})

export const adminApi = createApi({
  reducerPath: 'adminApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: [
    'AdminStats',
    'AdminUser',
    'AdminClub',
    'AdminRide',
    'AdminListing',
    'AdminReport',
    'AdminNotification',
    'AdminApproval',
    'AdminBranding',
    'AdminRole',
    'AdminRecovery',
    // Pre-registered for the admin redesign (docs/web-redesign/07-foundation-api.md).
    // injectEndpoints cannot add tag types, so every planned admin domain is declared here.
    'AdminEvent',
    'AdminBusiness',
    'AdminCampaign',
    'AdminDiscount',
    'AdminFeatured',
    'AdminMonitoring',
    'AdminSlowQuery',
    'AdminJob',
    'AdminSettings',
    'AdminLaunchInterest',
  ],
  endpoints: () => ({}),
})

export const eventsApi = createApi({
  reducerPath: 'eventsApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Event', 'EventList', 'EventTicket', 'EventOrder', 'EventMetrics'],
  endpoints: () => ({}),
})

export const expensesApi = createApi({
  reducerPath: 'expensesApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Expense', 'ExpenseList', 'ExpenseSplit'],
  endpoints: () => ({}),
})

export const platformApi = createApi({
  reducerPath: 'platformApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['PlatformBranding'],
  endpoints: () => ({}),
})

// ── Domains pre-registered for the web redesign ───────────────────────────────
// Each new feature module (features/<domain>/api.ts) injects into exactly one of
// these. They exist up front so feature tracks never edit this file or the store.

/** In-app notifications: list, unread count, mark read (`/notifications`). */
export const notificationsApi = createApi({
  reducerPath: 'notificationsApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Notification', 'NotificationList', 'NotificationCount'],
  endpoints: () => ({}),
})

/** Signed-in account: preferences, privacy, sessions, devices (`/account/*`). */
export const accountApi = createApi({
  reducerPath: 'accountApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Account', 'AccountPreferences', 'AccountSession', 'AccountDevice'],
  endpoints: () => ({}),
})

/** Garage: a rider's bikes and service records (`/users/me/bikes` and garage routes). */
export const garageApi = createApi({
  reducerPath: 'garageApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['GarageBike', 'GarageBikeList', 'GarageService'],
  endpoints: () => ({}),
})

/** Friends / follow graph and friend groups. */
export const friendsApi = createApi({
  reducerPath: 'friendsApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Friend', 'FriendList', 'FriendRequest', 'FriendGroup'],
  endpoints: () => ({}),
})

/** Geocoding / place search through the backend (replaces direct Nominatim calls). */
export const geoApi = createApi({
  reducerPath: 'geoApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['GeoSearch', 'GeoPlace'],
  endpoints: () => ({}),
})

/** Marketplace offers (`/marketplace/:id/offers`). */
export const offersApi = createApi({
  reducerPath: 'offersApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Offer', 'OfferList'],
  endpoints: () => ({}),
})

/** Comments on posts (`/posts/:id/comments`). */
export const commentsApi = createApi({
  reducerPath: 'commentsApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Comment', 'CommentList'],
  endpoints: () => ({}),
})

/** Reports filed by users (`/posts/reports`). Admin moderation of reports lives in adminApi. */
export const reportsApi = createApi({
  reducerPath: 'reportsApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Report', 'ReportList'],
  endpoints: () => ({}),
})

export const ALL_APIS = [
  clubsApi,
  ridesApi,
  marketplaceApi,
  feedApi,
  userApi,
  businessApi,
  mediaApi,
  adminApi,
  eventsApi,
  expensesApi,
  platformApi,
  notificationsApi,
  accountApi,
  garageApi,
  friendsApi,
  geoApi,
  offersApi,
  commentsApi,
  reportsApi,
] as const
