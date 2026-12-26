/**
 * Signed-in account routes. `/account/*` lives in backend `src/routes/auth/auth.routes.ts`
 * (mounted on /api/account); the export lives on the users router.
 */
export const ACCOUNT_ENDPOINTS = {
  /** GET → { preferences } (defaults when no row yet) · PATCH partial → { preferences } */
  preferences: '/account/preferences',
  /** GET → { items } · POST → { contact } */
  emergencyContacts: '/account/emergency-contacts',
  /** PATCH → { contact } · DELETE → null (promotes the next contact to primary) */
  emergencyContact: (id: string) => `/account/emergency-contacts/${encodeURIComponent(id)}`,
  /** DELETE: permanent self-service deletion (cascade). */
  me: '/account/me',
  /** GET: JSON export of the caller's own data (no secrets, no other users' data). */
  export: '/users/me/export',
} as const
