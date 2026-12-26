'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { ChatWorkspace, ChatWorkspaceSkeleton } from '@/components/ai/ChatWorkspace'
import { ErrorState } from '@/components/patterns/error-state'
import { NoConsoleAccess } from '@/components/patterns/no-console-access'
import { otherManagedClubs, useClubContext } from '@/contexts/club-context'
import { ADMIN_ROLES, BRAND_PORTAL_ROLES } from '@/core/auth/roles'
import { CLUB_MANAGE_PERMISSION_CODES, useCan } from '@/core/auth/use-can'
import { useGetClubQuery } from '@/features/clubs/api'
import { signOutAndReset } from '@/lib/sign-out'
import { useSchemeScope } from '@/lib/theme/use-color-scheme'
import { hasAnyRole, useAuth } from '@/lib/use-auth'

/**
 * /chat is part of the console (owner decision 4): club managers, brand owners and the Revvie
 * team. Riders signed in without any of those roles get the same NoConsoleAccess screen as the
 * club console shell. Mirrors the shell's gate in components/app/app-layout.tsx, including
 * waiting for the active club's permissions so a manager never sees the no-access screen.
 */
export function ChatAccessGate() {
  useSchemeScope()
  const router = useRouter()
  const { user, hasSession, isPending } = useAuth()
  const { club: activeClub, clubs, selectClub, loading: clubsLoading } = useClubContext()
  const {
    isLoading: clubDetailsLoading,
    isFetching: clubDetailsFetching,
    isError: clubDetailsError,
    error: clubDetailsErr,
    refetch: refetchClubDetails,
  } = useGetClubQuery(activeClub?.id ?? '', { skip: !activeClub?.id })

  const hasManagerAccess = useCan(...CLUB_MANAGE_PERMISSION_CODES)
  const hasBrandAccess = hasAnyRole(user, ...BRAND_PORTAL_ROLES)
  const isAdmin = hasAnyRole(user, ...ADMIN_ROLES)
  const gateSettled =
    !clubsLoading && (!activeClub || !clubDetailsLoading || clubDetailsError)

  useEffect(() => {
    if (!isPending && !hasSession) router.replace('/login?next=%2Fchat')
  }, [isPending, hasSession, router])

  if (isPending || !hasSession || !user || !gateSettled) return <ChatWorkspaceSkeleton />

  if (!hasManagerAccess && !hasBrandAccess && !isAdmin) {
    // A transient details failure (5xx, timeout, offline) is not a lack of permission.
    const detailsStatus = (clubDetailsErr as { status?: unknown } | undefined)?.status
    if (clubDetailsError && ![401, 403, 404].includes(Number(detailsStatus))) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-canvas">
          <ErrorState
            variant="screen"
            what="load your club"
            error={clubDetailsErr}
            onRetry={refetchClubDetails}
            retrying={clubDetailsFetching}
          />
        </div>
      )
    }
    return (
      <NoConsoleAccess
        account={user.email ?? user.name}
        otherClubs={otherManagedClubs(clubs, activeClub?.id)}
        onSelectClub={selectClub}
        onSignOut={() => void signOutAndReset('/')}
      />
    )
  }

  const home = hasManagerAccess
    ? { href: '/home', label: 'Club console' }
    : hasBrandAccess
      ? { href: '/brand/dashboard', label: 'Brand portal' }
      : { href: '/admin', label: 'Admin console' }

  return <ChatWorkspace home={home} />
}
