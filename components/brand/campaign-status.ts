import type { BadgeTone } from '@/components/ui/badge'
import type { AdPlacementSlot, AdStatus } from '@/entities/business/model'

/** Status badge tone. `live` only for campaigns that are actually running. */
export const CAMPAIGN_STATUS_TONE: Record<AdStatus, BadgeTone> = {
  DRAFT: 'neutral',
  PENDING_APPROVAL: 'info',
  ACTIVE: 'live',
  PAUSED: 'warning',
  COMPLETED: 'neutral',
  REJECTED: 'danger',
}

export const CAMPAIGN_STATUS_LABEL: Record<AdStatus, string> = {
  DRAFT: 'Draft',
  PENDING_APPROVAL: 'In review',
  ACTIVE: 'Live',
  PAUSED: 'Paused',
  COMPLETED: 'Ended',
  REJECTED: 'Rejected',
}

/** Placements the backend accepts (`slotEnum` in business.routes.ts). */
export const AD_SLOTS: { value: AdPlacementSlot; label: string; description: string }[] = [
  { value: 'HOME_FEED', label: 'Home feed', description: 'In the rider home feed' },
  { value: 'DISCOVER_TOP', label: 'Discover', description: 'Top of the Discover tab' },
  {
    value: 'MARKETPLACE_INLINE',
    label: 'Marketplace',
    description: 'Between marketplace listings',
  },
  { value: 'CHAT_LIST_TOP', label: 'Chat list', description: 'Top of the conversations list' },
  {
    value: 'POST_RIDE_SUMMARY',
    label: 'After a ride',
    description: 'On the ride summary screen',
  },
]

/** An approved campaign past its end date is over, whatever its stored status says. */
export function campaignState(
  c: { status: AdStatus; endsAt: string },
  now = Date.now(),
): AdStatus {
  if ((c.status === 'ACTIVE' || c.status === 'PAUSED') && new Date(c.endsAt).getTime() < now)
    return 'COMPLETED'
  return c.status
}

type Running = {
  status: AdStatus
  startsAt: string
  endsAt: string
  budgetPaise: number
  spentPaise: number
  impressionCap?: number | null
  impressionCount: number
}

/**
 * What the badge says. An approved campaign is only "Live" while the server would serve it
 * (backend delivery.service): inside its dates, from a verified business, with budget and
 * views left.
 */
export function campaignBadge(
  c: Running,
  verified: boolean,
  now = Date.now(),
): { label: string; tone: BadgeTone; live: boolean } {
  const state = campaignState(c, now)
  const held = (label: string, tone: BadgeTone) => ({ label, tone, live: false })
  if (state === 'ACTIVE') {
    if (c.budgetPaise > 0 && c.spentPaise >= c.budgetPaise)
      return held('Budget used', 'neutral')
    if (c.impressionCap != null && c.impressionCount >= c.impressionCap)
      return held('Cap reached', 'neutral')
    if (new Date(c.startsAt).getTime() > now) return held('Scheduled', 'info')
    if (!verified) return held('Approved', 'info')
  }
  return {
    label: CAMPAIGN_STATUS_LABEL[state],
    tone: CAMPAIGN_STATUS_TONE[state],
    live: state === 'ACTIVE',
  }
}

export const AD_SLOT_LABEL: Record<AdPlacementSlot, string> = Object.fromEntries(
  AD_SLOTS.map((s) => [s.value, s.label]),
) as Record<AdPlacementSlot, string>

/**
 * Owners can edit a campaign while it is a draft, in review, live or paused. Editing a live
 * campaign sends it back to review (backend PATCH sets PENDING_APPROVAL). Rejected and
 * ended campaigns stay as they are: the backend keeps REJECTED on edit, so editing them
 * would look like a resubmission that never happens.
 */
export function canEditCampaign(status: AdStatus): boolean {
  return status === 'DRAFT' || status === 'PENDING_APPROVAL' || status === 'ACTIVE' || status === 'PAUSED'
}
