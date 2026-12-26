/**
 * Account recovery helpers (pure, unit-tested). Mirrors the backend rules in
 * `backend/src/routes/admin/admin.recovery.routes.ts`:
 * - any console admin (Admin, Co-admin) may read the queue and ask for more information;
 * - only an Admin may approve or reject, because approval retires sign-in factors.
 */
import type { TimelineItem } from '@/components/patterns'
import type {
  AdminRecoveryCase,
  AdminRecoveryEvent,
  RecoveryFactor,
  RecoveryStatus,
} from '@/entities/admin/model'

import type { StatusStyle } from '../../_lib/moderation'
import { humanize } from '../../_lib/moderation'

export const RECOVERY_STATUSES: readonly RecoveryStatus[] = [
  'PENDING_REVIEW',
  'NEEDS_INFO',
  'APPROVED',
  'PROCESSING',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
  'EXPIRED',
]

export const RECOVERY_STATUS: Record<RecoveryStatus, StatusStyle> = {
  PENDING_REVIEW: { label: 'Waiting for review', tone: 'warning' },
  NEEDS_INFO: { label: 'Asked for more info', tone: 'info' },
  APPROVED: { label: 'Approved, on hold', tone: 'info' },
  PROCESSING: { label: 'Releasing', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'live' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  EXPIRED: { label: 'Expired', tone: 'neutral' },
}

export const RECOVERY_FACTORS: { value: RecoveryFactor; label: string; hint: string }[] = [
  { value: 'EMAIL', label: 'Email address', hint: 'The email currently on the account.' },
  { value: 'PHONE', label: 'Phone number', hint: 'The phone number currently on the account.' },
  { value: 'OAUTH', label: 'Google sign-in', hint: 'Linked Google accounts.' },
  { value: 'PASSKEY', label: 'Passkeys', hint: 'Every passkey registered on the account.' },
]

/** The backend caps the list at 100 and has no paging. */
export const RECOVERY_LIST_LIMIT = 100

/** A reviewer can still act on these; everything else is final or inside the hold. */
export function isActionable(status: RecoveryStatus): boolean {
  return status === 'PENDING_REVIEW' || status === 'NEEDS_INFO'
}

/** Approval needs a matched account; the backend refuses it otherwise. */
export function canApprove(rc: Pick<AdminRecoveryCase, 'status' | 'user'>): boolean {
  return isActionable(rc.status) && !!rc.user
}

const EVENT_LABELS: Record<string, string> = {
  RECOVERY_REQUESTED: 'Rider asked to recover the account',
  RECOVERY_APPROVED: 'Approved, seven-day hold started',
  RECOVERY_CANCELLED: 'Cancelled',
  RECOVERY_COMPLETED: 'Completed, new sign-in released',
  FACTOR_LINKED: 'Sign-in method linked',
  FACTOR_LINK_REJECTED: 'Sign-in link refused',
  PASSWORDS_PURGED: 'Old passwords removed',
}

const EVENT_TONES: Record<string, TimelineItem['tone']> = {
  RECOVERY_APPROVED: 'info',
  RECOVERY_COMPLETED: 'live',
  RECOVERY_CANCELLED: 'neutral',
  FACTOR_LINK_REJECTED: 'warning',
}

/** Recovery audit events as timeline rows, oldest first (the API already sorts them). */
export function recoveryTimeline(events: readonly AdminRecoveryEvent[]): TimelineItem[] {
  return events.map((e) => ({
    id: e.id,
    title: EVENT_LABELS[e.type] ?? humanize(e.type),
    timestamp: e.createdAt,
    tone: EVENT_TONES[e.type] ?? 'neutral',
  }))
}
