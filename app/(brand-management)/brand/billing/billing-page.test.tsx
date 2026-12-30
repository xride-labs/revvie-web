import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import BrandBillingPage from './page'

const billing = vi.hoisted(() => ({ value: {} as Record<string, unknown> }))

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }))
vi.mock('@/components/brand/brand-page', () => ({
  BrandPage: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  BrandPageGate: ({ children }: { children: (a: unknown) => React.ReactNode }) => (
    <>{children({ business: { displayName: 'Torque Garage' }, businessId: 'b1' })}</>
  ),
}))
vi.mock('@/features/business/api', () => ({
  useGetBillingStatusQuery: () => billing.value,
  useCreateBillingCheckoutMutation: () => [vi.fn(), { isLoading: false }],
}))

describe('brand billing', () => {
  it('does not sell Brand Pro', () => {
    billing.value = { data: { tier: 'FREE', expiresAt: null }, refetch: vi.fn() }
    render(<BrandBillingPage />)
    expect(screen.getByText('Free')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /checkout/i })).toBeNull()
    expect(screen.queryByText(/brand pro/i)).toBeNull()
  })

  it('still tells a paying business how to manage its plan', () => {
    billing.value = { data: { tier: 'PRO', expiresAt: '2027-02-01' }, refetch: vi.fn() }
    render(<BrandBillingPage />)
    expect(screen.getByText('Brand Pro')).toBeTruthy()
    expect(screen.getByRole('link', { name: /email/i })).toBeTruthy()
  })
})
