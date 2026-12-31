'use client'

import { ArrowSquareOutIcon, RobotIcon } from '@phosphor-icons/react'

import { useGetAiAdminSessionQuery } from '@/features/admin/api/platform'

/**
 * The Revvie AI admin console (revvie-ai `apps/admin`) lives on its own origin and shares the
 * backend's sign-in cookie. Production origin per revvie-ai/docs/DEPLOY.md; override with
 * NEXT_PUBLIC_AI_ADMIN_URL for staging.
 */
export const AI_ADMIN_URL = (
  process.env.NEXT_PUBLIC_AI_ADMIN_URL || 'https://admin.revvie.xride-labs.in'
).replace(/\/+$/, '')

/**
 * True only when `GET /admin/ai/session` accepts the signed-in account (a verified global
 * super_admin/admin role assignment). Any error, including 401/403, means no: we never offer
 * a console the account can't open. `eligible` skips the call for accounts that would only
 * get a 403 (co-admins).
 */
export function useAiConsoleAccess(eligible: boolean): boolean {
  const { data } = useGetAiAdminSessionQuery(undefined, { skip: !eligible })
  return eligible && !!data
}

/** External link to the AI console. Render it only when `useAiConsoleAccess()` is true. */
export function AiConsoleLink({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <a
      href={AI_ADMIN_URL}
      target="_blank"
      rel="noreferrer"
      onClick={onNavigate}
      className="flex min-h-11 items-center gap-3 rounded-md px-3 font-display text-sm font-semibold text-text-secondary transition-colors hover:bg-elevated hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
    >
      <RobotIcon size={20} aria-hidden />
      <span className="flex-1">AI console</span>
      <ArrowSquareOutIcon size={16} className="text-text-muted" aria-hidden />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  )
}
