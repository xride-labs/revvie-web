import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import AdminMarketplacePage from './page'

const api = vi.hoisted(() => ({
  list: vi.fn((_args: Record<string, unknown>) => ({
    data: { items: [], pagination: { total: 0 } },
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  })),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/admin/marketplace',
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('@/features/admin/api', () => ({
  useGetListingsQuery: api.list,
  useLazyGetListingsQuery: () => [vi.fn()],
  useUpdateListingStatusMutation: () => [vi.fn()],
  useDeleteListingMutation: () => [vi.fn(), { isLoading: false }],
}))

describe('admin marketplace', () => {
  it('filters to listings with no location', () => {
    render(<AdminMarketplacePage />)
    const filter = screen.getByRole('button', { name: 'Missing location' })
    expect(filter).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(filter)
    expect(filter).toHaveAttribute('aria-pressed', 'true')
    expect(api.list).toHaveBeenCalledWith(
      expect.objectContaining({ missingLocation: 'true', page: 1 }),
    )
    expect(screen.getByText('No listings match these filters')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }))
    expect(filter).toHaveAttribute('aria-pressed', 'false')
  })
})
