'use client'

import { useMemo } from 'react'

import { listRole } from '@/contexts/club-context'
import { useGetMyClubsQuery } from '@/features/clubs/api'
import { useAuth } from '@/lib/use-auth'

import type { HostClubOption } from './event-form'

/** Roles the backend lets host a club event (owner/founder/admin/officer/ride captain/moderator). */
const HOST_ROLES = new Set(['FOUNDER', 'OWNER', 'ADMIN', 'OFFICER', 'RIDE_CAPTAIN', 'MODERATOR'])

/** Clubs the signed-in user can host events for, from `GET /clubs/my`. */
export function useHostClubs(): { clubs: HostClubOption[]; loading: boolean } {
  const { user } = useAuth()
  const { data, isLoading } = useGetMyClubsQuery()
  const clubs = useMemo(
    () =>
      (data?.items ?? [])
        .filter(
          (c) => c.ownerId === user?.id || HOST_ROLES.has(listRole(c)?.toUpperCase() ?? ''),
        )
        .map((c) => ({ id: c.id, name: c.name })),
    [data, user?.id],
  )
  return { clubs, loading: isLoading }
}
