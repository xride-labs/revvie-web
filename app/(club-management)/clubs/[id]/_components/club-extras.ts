import type { ClubDetails } from '@/entities/club/model'

/**
 * Fields `GET /clubs/:id` sends that the frozen `ClubDetails` type does not declare
 * (club.service.ts getClubById: `_count.groups`, `upcomingRide`). Read defensively: the
 * RTK hook does not validate, so anything here may be missing.
 */
export interface UpcomingRide {
  id: string
  title: string
  scheduledAt: string | null
  startLocation: string | null
  participants: number | null
}

export function clubGroupCount(club: ClubDetails): number | null {
  const count = (club._count as { groups?: unknown } | undefined)?.groups
  return typeof count === 'number' ? count : null
}

export function clubUpcomingRide(club: ClubDetails): UpcomingRide | null {
  const raw = (club as unknown as { upcomingRide?: unknown }).upcomingRide
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || typeof r.title !== 'string') return null
  const counts = r._count as { participants?: unknown } | undefined
  const participants =
    typeof r.participantCount === 'number'
      ? r.participantCount
      : typeof counts?.participants === 'number'
        ? counts.participants
        : null
  return {
    id: r.id,
    title: r.title,
    scheduledAt: typeof r.scheduledAt === 'string' ? r.scheduledAt : null,
    startLocation: typeof r.startLocation === 'string' ? r.startLocation : null,
    participants,
  }
}

export const JOIN_POLICY_LABEL: Record<string, string> = {
  OPEN: 'Open to everyone',
  APPLICATION: 'By application',
  INVITE_ONLY: 'Invite only',
}
