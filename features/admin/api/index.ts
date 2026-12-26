/**
 * Barrel for the admin RTK endpoints. Every hook name that `features/admin/api.ts` used to
 * export is re-exported here unchanged, so `import { useGetUsersQuery } from '@/features/admin/api'`
 * keeps working.
 *
 * Ownership (docs/web-redesign/07-foundation-api.md):
 * - people.ts        dashboard stats, users, admin roles
 * - content.ts       moderation: rides, clubs, listings, reports, approvals, businesses, campaigns, discounts
 * - ops.ts           notification log, settings, branding, recovery
 * - manager-bulk.ts  club-manager / brand-manager bulk actions
 * New admin domains (monitoring, jobs, featured, events...) go in a NEW file here and are
 * re-exported below; never grow the existing files from two tracks at once.
 */
export * from './people'
export * from './content'
export * from './ops'
export * from './manager-bulk'

/** @deprecated kept for old imports; use the domain slice (adminOpsApi etc.). */
export { adminOpsApi as adminApiSlice } from './ops'
