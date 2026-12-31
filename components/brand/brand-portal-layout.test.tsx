import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BrandPortalLayout } from './brand-portal-layout'

const nav = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
const context = vi.hoisted(() => ({ value: {} as Record<string, unknown> }))
const auth = vi.hoisted(() => ({ down: false }))

vi.mock('next/navigation', () => ({
  useRouter: () => nav,
  usePathname: () => '/brand/dashboard',
}))
vi.mock('@/contexts/business-context', () => ({
  useBusinessContext: () => context.value,
}))
vi.mock('@/contexts/tenant-context', () => ({
  useTenantContext: () => ({ type: 'CONSUMER' }),
}))
vi.mock('@/features/business/api', () => ({
  useGetBusinessQuery: () => ({ isLoading: false, isError: false }),
}))
vi.mock('@/lib/use-auth', () => ({
  hasAnyRole: () => false,
  useAuth: () =>
    auth.down
      ? { user: null, hasSession: false, isPending: false, loadError: new Error('down'), retry: vi.fn() }
      : {
          user: { id: 'u1', name: 'Asha', email: null, image: null, roles: ['USER'] },
          hasSession: true,
          isPending: false,
        },
}))
vi.mock('@/lib/sign-out', () => ({ signOutAndReset: vi.fn() }))
vi.mock('@/lib/theme/use-color-scheme', () => ({ useSchemeScope: vi.fn() }))
vi.mock('@/components/patterns/color-scheme-picker', () => ({
  ColorSchemePicker: () => null,
}))

const moderatorShop = {
  id: 'b1',
  displayName: 'Torque Garage',
  categories: ['MECHANIC'],
  verification: 'APPROVED',
  viewerRole: 'BOOKINGS_DESK',
  onboardingCompleted: true,
}

function base(patch: Record<string, unknown> = {}) {
  return {
    business: moderatorShop,
    businesses: [moderatorShop],
    loading: false,
    loadError: null,
    reload: vi.fn(),
    selectBusiness: vi.fn(),
    role: 'BOOKINGS_DESK',
    permissions: ['business:manage_listings'],
    ...patch,
  }
}

describe('brand portal gate', () => {
  beforeEach(() => {
    nav.push.mockReset()
    nav.replace.mockReset()
    auth.down = false
    context.value = base()
  })

  it('opens for a team member with no business-wide permission', () => {
    render(<BrandPortalLayout>page body</BrandPortalLayout>)
    expect(screen.getByText('page body')).toBeTruthy()
    expect(nav.push).not.toHaveBeenCalled()
  })

  it('shows only the pages the role allows', () => {
    render(<BrandPortalLayout>page body</BrandPortalLayout>)
    expect(screen.getAllByRole('link', { name: /services/i }).length).toBeGreaterThan(0)
    expect(screen.queryByRole('link', { name: /^team$/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /billing/i })).toBeNull()
  })

  it('offers a retry, not the sign-in page, when nobody can be asked who this is', () => {
    auth.down = true
    render(<BrandPortalLayout>page body</BrandPortalLayout>)
    expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy()
    expect(nav.replace).not.toHaveBeenCalled()
  })

  it('sends someone with no business to setup', () => {
    context.value = base({ business: null, businesses: [], role: null, permissions: [] })
    render(<BrandPortalLayout>page body</BrandPortalLayout>)
    expect(nav.push).toHaveBeenCalledWith('/brand/onboard')
  })

  it('offers a retry instead of setup when the business list cannot load', () => {
    const reload = vi.fn()
    context.value = base({
      business: null,
      businesses: [],
      role: null,
      permissions: [],
      loadError: { status: 500 },
      reload,
    })
    render(<BrandPortalLayout>page body</BrandPortalLayout>)
    expect(nav.push).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    expect(reload).toHaveBeenCalled()
  })
})
