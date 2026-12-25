'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { ChatWorkspace, ChatWorkspaceSkeleton } from '@/components/ai/ChatWorkspace'
import { NoConsoleAccess } from '@/components/patterns/no-console-access'
import { useClubContext } from '@/contexts/club-context'
import { ADMIN_ROLES, BRAND_PORTAL_ROLES } from '@/core/auth/roles'
import { CLUB_MANAGE_PERMISSION_CODES, useCan } from '@/core/auth/use-can'
import { useGetClubQuery } from '@/features/clubs/api'
import { signOut } from '@/lib/auth-client'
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
  const { club: activeClub, loading: clubsLoading } = useClubContext()
  const { isLoading: clubDetailsLoading, isError: clubDetailsError } = useGetClubQuery(
    activeClub?.id ?? '',
    { skip: !activeClub?.id },
  )

  const hasManagerAccess = useCan(...CLUB_MANAGE_PERMISSION_CODES)
  const hasBrandAccess = hasAnyRole(user, ...BRAND_PORTAL_ROLES)
  const isAdmin = hasAnyRole(user, ...ADMIN_ROLES)
  const gateSettled = !clubsLoading && (!activeClub || !clubDetailsLoading || clubDetailsError)

  useEffect(() => {
    if (!isPending && !hasSession) router.replace('/login?next=%2Fchat')
  }, [isPending, hasSession, router])

  if (isPending || !hasSession || !user || !gateSettled) return <ChatWorkspaceSkeleton />

  if (!hasManagerAccess && !hasBrandAccess && !isAdmin) {
    return (
      <NoConsoleAccess
        account={user.email ?? user.name}
        onSignOut={() => void signOut().then(() => router.push('/'))}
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
