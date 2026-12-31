import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { BusinessPanel } from './business-panel'

const record = (id: string, displayName: string) => ({
  id,
  slug: id,
  displayName,
  verification: 'APPROVED',
  categories: [],
  createdAt: '2026-12-20T10:00:00.000Z',
})

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/components/admin/admin-viewer', () => ({
  useConsumerHref: () => (path: string) => path,
}))
vi.mock('@/features/admin/api', () => ({
  useGetAllBusinessesQuery: () => ({
    data: {
      items: [record('a', 'Garage A'), record('b', 'Garage B')],
      pagination: { total: 2 },
    },
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useApproveBusinessSubmissionMutation: () => [vi.fn()],
  useRejectBusinessSubmissionMutation: () => [vi.fn(), { isLoading: false }],
  useDeleteBusinessMutation: () => [vi.fn(), { isLoading: false }],
}))
vi.mock('@/features/admin/api/moderation', () => ({
  // As RTK Query does it: `data` is the last record that arrived, whichever id it was for;
  // `currentData` is only ever the one asked for. Garage B is still on its way.
  useGetAdminBusinessQuery: (id: string) => ({
    data: record('a', 'Garage A'),
    currentData: id === 'a' ? record('a', 'Garage A') : undefined,
    isError: false,
    isFetching: id !== 'a',
    refetch: vi.fn(),
  }),
  useUpdateAdminBusinessMutation: () => [vi.fn(), { isLoading: false }],
}))

function editFromRow(name: string) {
  fireEvent.keyDown(screen.getByRole('button', { name: `Actions for ${name}` }), {
    key: 'Enter',
  })
  fireEvent.click(screen.getByRole('menuitem', { name: 'Edit details' }))
}

describe('admin business edit', () => {
  it('never fills the form with another business while its own is loading', () => {
    render(<BusinessPanel search="" onSearchChange={() => {}} />)

    editFromRow('Garage B')

    expect(screen.queryByDisplayValue('Garage A')).not.toBeInTheDocument()
  })

  it('opens on the business that was picked', () => {
    render(<BusinessPanel search="" onSearchChange={() => {}} />)

    editFromRow('Garage A')

    expect(screen.getByDisplayValue('Garage A')).toBeInTheDocument()
  })
})
