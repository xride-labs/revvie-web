import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { AppLayout } from './app-layout'

vi.mock('next/navigation', () => ({
  usePathname: () => '/clubs',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))
vi.mock('@/lib/use-auth', () => ({
  useAuth: () => ({
    user: { name: 'Mike Wilson', email: 'mike@example.com', roles: ['CLUB_OWNER'] },
    hasSession: true,
    isPending: false,
  }),
  hasAnyRole: () => false,
}))
vi.mock('@/lib/theme/use-color-scheme', () => ({ useSchemeScope: () => undefined }))
vi.mock('@/contexts/tenant-context', () => ({ useTenantContext: () => ({ type: 'CONSUMER' }) }))
vi.mock('@/contexts/club-context', () => ({
  useClubContext: () => ({ club: null, clubs: [], selectClub: vi.fn(), loading: false }),
  otherManagedClubs: () => [],
}))
vi.mock('@/core/auth/use-can', () => ({ useCan: () => true, CLUB_MANAGE_PERMISSION_CODES: [] }))
vi.mock('@/features/clubs/api', () => ({ useGetClubQuery: () => ({}) }))
vi.mock('@/features/business/api', () => ({ useGetMyBusinessesQuery: () => ({}) }))
vi.mock('@/features/notifications/components/notifications-bell', () => ({
  NotificationsBell: () => null,
}))
vi.mock('@/components/ai/AiCoPilot', () => ({ AiCoPilot: () => null }))

describe('console shell on a phone', () => {
  it.each(['Profile', 'logo'])('closes the drawer when the %s link is followed', async (which) => {
    render(<AppLayout>page</AppLayout>)
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
    const drawer = screen.getByRole('dialog')

    if (which === 'logo') {
      fireEvent.click(within(drawer).getByRole('link', { name: /^Revvie\s*Club console$/ }))
    } else {
      fireEvent.keyDown(within(drawer).getByRole('button', { name: /Mike Wilson/ }), {
        key: 'Enter',
      })
      fireEvent.click(screen.getByRole('menuitem', { name: 'Profile' }))
    }

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})
