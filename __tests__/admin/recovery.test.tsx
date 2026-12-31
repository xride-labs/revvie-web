import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import RecoveryAdminPage from '@/app/admin/recovery/page'
import {
  canApprove,
  isActionable,
  recoveryTimeline,
} from '@/app/admin/recovery/_lib/recovery'
import { adminRecoveryDetailSchema } from '@/entities/admin/model'

const viewer = vi.hoisted(() => ({ isSuperAdmin: true }))

const pending = {
  id: 'rec_1',
  status: 'PENDING_REVIEW',
  destinationChannel: 'EMAIL',
  destinationValue: 'new@example.com',
  explanation: 'Lost my phone and old inbox',
  reviewerNote: null,
  retireFactors: [],
  approvedAt: null,
  releaseAt: null,
  completedAt: null,
  cancelledAt: null,
  rejectedAt: null,
  expiresAt: '2026-11-01T00:00:00.000Z',
  lastError: null,
  createdAt: '2026-10-11T00:00:00.000Z',
  user: { id: 'u1', name: 'Rider One', username: 'rider1' },
  reviewer: null,
}

vi.mock('@/components/admin/admin-viewer', () => ({
  useAdminViewer: () => ({
    id: 'admin',
    name: 'Admin',
    email: null,
    image: null,
    roles: viewer.isSuperAdmin ? ['ADMIN'] : ['CO_ADMIN'],
    isSuperAdmin: viewer.isSuperAdmin,
  }),
}))
vi.mock('@/features/admin/api', () => {
  const mutation = () => [vi.fn(), { isLoading: false }]
  return {
    useGetRecoveriesQuery: () => ({
      data: [pending],
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    }),
    useGetRecoveryQuery: () => ({ data: undefined, isFetching: false, isError: false }),
    useApproveRecoveryMutation: mutation,
    useRejectRecoveryMutation: mutation,
    useRequestRecoveryInfoMutation: mutation,
  }
})
vi.mock('@/components/ui/sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function openRowMenu() {
  const trigger = screen.getByRole('button', { name: /actions for rider one/i })
  // Radix opens on ArrowDown (Enter/Space toggle), which avoids jsdom's missing PointerEvent.
  fireEvent.keyDown(trigger, { key: 'ArrowDown' })
}

describe('admin recovery queue', () => {
  beforeEach(() => {
    viewer.isSuperAdmin = true
  })

  it('lists the request with its verified destination and status', () => {
    render(<RecoveryAdminPage />)
    // Listed under the name on narrow screens and in its own column on wide ones.
    const [destination] = screen.getAllByText('new@example.com')
    const row = destination.closest('tr') as HTMLElement
    expect(within(row).getAllByText(/waiting for review/i).length).toBeGreaterThan(0)
  })

  it('offers approve and reject to an Admin', async () => {
    render(<RecoveryAdminPage />)
    openRowMenu()
    expect(await screen.findByRole('menuitem', { name: /approve/i })).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: /reject/i })).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: /more info/i })).toBeTruthy()
  })

  it('hides approve and reject from co-admins but keeps asking for info', async () => {
    viewer.isSuperAdmin = false
    render(<RecoveryAdminPage />)
    openRowMenu()
    expect(await screen.findByRole('menuitem', { name: /more info/i })).toBeTruthy()
    expect(screen.queryByRole('menuitem', { name: /approve/i })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: /reject/i })).toBeNull()
  })

  it('drops OTPs, receipt tokens, and previous factors from parsed responses', () => {
    const parsed = adminRecoveryDetailSchema.parse({
      ...pending,
      otp: '123456',
      receiptToken: 'secret-receipt',
      previousEmail: 'old@example.com',
      events: [{ id: 'e1', type: 'REQUESTED', actorUserId: null, createdAt: pending.createdAt }],
    })

    expect(JSON.stringify(parsed)).not.toMatch(/123456|secret-receipt|old@example.com/)
    expect(parsed.events).toHaveLength(1)
  })
})

describe('recovery rules', () => {
  it('only pending and needs-info requests can be acted on', () => {
    expect(isActionable('PENDING_REVIEW')).toBe(true)
    expect(isActionable('NEEDS_INFO')).toBe(true)
    expect(isActionable('APPROVED')).toBe(false)
    expect(isActionable('COMPLETED')).toBe(false)
  })

  it('cannot approve a request with no matching account', () => {
    expect(canApprove({ status: 'PENDING_REVIEW', user: null })).toBe(false)
    expect(
      canApprove({ status: 'PENDING_REVIEW', user: { id: 'u', name: null, username: null } }),
    ).toBe(true)
  })

  it('labels known audit events and humanises unknown ones', () => {
    const items = recoveryTimeline([
      { id: 'a', type: 'RECOVERY_APPROVED', actorUserId: 'x', createdAt: '2026-10-12T00:00:00Z' },
      { id: 'b', type: 'SOMETHING_NEW', actorUserId: null, createdAt: '2026-10-13T00:00:00Z' },
    ])
    expect(items[0].title).toMatch(/hold started/i)
    expect(items[0].tone).toBe('info')
    expect(items[1].title).toBe('Something new')
  })
})
