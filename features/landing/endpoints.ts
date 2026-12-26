/**
 * Public, unauthenticated backend routes (backend `src/routes/public/public.routes.ts`).
 * Same paths the events / marketplace features use; repeated here because a feature may not
 * import another feature.
 */
export const LANDING_ENDPOINTS = {
  publicEvents: '/public/events',
  publicListings: '/public/marketplace',
} as const
