'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import { useGetClubQuery, useGetMyClubsQuery } from '@/features/clubs/api'
import type { Club } from '@/entities/club/model'
import { useTenantContext } from './tenant-context'

interface ClubContextValue {
  club: Club | null
  clubs: Club[]
  loading: boolean
  reload: () => Promise<void>
  selectClub: (id: string) => void
  /** Legacy upper-cased viewer role (e.g. "FOUNDER"); falls back to the list `role`. */
  role: string | null
  /** Effective permission codes for the active club; [] when nothing is selected. */
  permissions: string[]
}

const ClubContext = createContext<ClubContextValue | null>(null)

/** Membership role names on GET /clubs/my that mean the viewer runs the club. */
const MANAGER_LIST_ROLES = ['FOUNDER', 'OWNER', 'ADMIN', 'OFFICER']

/**
 * True when the /clubs/my `role` says the viewer manages this club. The list carries the
 * role name ("FOUNDER" for owners, otherwise the role's name or slug), not permission codes,
 * so custom manage roles are not detectable here; the club details call settles those.
 */
export function isManagerListRole(role: string | null | undefined): boolean {
  if (!role) return false
  return MANAGER_LIST_ROLES.includes(
    role
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_'),
  )
}

/**
 * Default active club: the first one the viewer manages, else the first in the list.
 * /clubs/my is ordered by joinedAt, so a manager who later joined another club as a rider
 * would otherwise land on that club and be shown the rider screen.
 */
export function pickDefaultClubId(
  clubs: ReadonlyArray<Pick<Club, 'id' | 'role'>>,
): string | null {
  return (clubs.find((c) => isManagerListRole(c.role)) ?? clubs[0])?.id ?? null
}

/**
 * Other clubs the viewer manages (by list role), offered on the no-access screen when the
 * active club is one they only ride with. Custom manage roles are not visible in the list
 * payload, so those clubs are not offered; the console's club switcher still reaches them.
 */
export function otherManagedClubs(
  clubs: ReadonlyArray<Pick<Club, 'id' | 'name' | 'role'>>,
  activeClubId: string | null | undefined,
): { id: string; name: string }[] {
  return clubs
    .filter((c) => c.id !== activeClubId && isManagerListRole(c.role))
    .map((c) => ({ id: c.id, name: c.name }))
}

export function ClubProvider({ children }: { children: ReactNode }) {
  const tenant = useTenantContext()
  const { data, isLoading: loading, refetch } = useGetMyClubsQuery()
  const clubs = data?.items ?? []
  // The active club is derived, not synced with an effect: a tenant subdomain pins it,
  // otherwise the user's pick (while it is still in the list), else the first managed club.
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null)
  const activeClubId =
    tenant.type === 'CLUB' && tenant.clubId
      ? tenant.clubId
      : selectedClubId && clubs.some((c) => c.id === selectedClubId)
        ? selectedClubId
        : pickDefaultClubId(clubs)

  const activeClub = clubs.find((c) => c.id === activeClubId) ?? null

  const selectClub = (id: string) => {
    if (tenant.type === 'CLUB' && tenant.clubId && id !== tenant.clubId) {
      const targetClub = clubs.find((c) => c.id === id)
      if (targetClub?.slug && typeof window !== 'undefined') {
        const parts = window.location.host.split('.')
        const root = parts.length > 2 ? parts.slice(1).join('.') : window.location.host
        // Cross-subdomain hop to the other tenant: a full navigation, not a router push.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = `${window.location.protocol}//${targetClub.slug}.${root}/dashboard`
        return
      }
    }
    if (clubs.some((c) => c.id === id)) setSelectedClubId(id)
  }

  // The list payload only carries `role`; effective permission codes live on
  // the details payload (`viewerPermissions`), so select them from there.
  const { data: clubDetails } = useGetClubQuery(activeClubId ?? '', {
    skip: !activeClubId,
  })
  // `viewerRole` is typed as a string but the API sends the Role relation for members
  // ("FOUNDER" only for owners); keep this field a string as its type promises.
  const viewerRole: unknown = clubDetails?.club.viewerRole
  const role =
    typeof viewerRole === 'string'
      ? viewerRole
      : viewerRole && typeof viewerRole === 'object' && 'name' in viewerRole
        ? String((viewerRole as { name: unknown }).name)
        : (activeClub?.role ?? null)
  const permissions = clubDetails?.club.viewerPermissions ?? []

  return (
    <ClubContext.Provider
      value={{
        club: activeClub,
        clubs,
        loading,
        reload: async () => {
          await refetch()
        },
        selectClub,
        role,
        permissions,
      }}
    >
      {children}
    </ClubContext.Provider>
  )
}

export function useClubContext() {
  const ctx = useContext(ClubContext)
  if (!ctx) throw new Error('useClubContext must be used within ClubProvider')
  return ctx
}
