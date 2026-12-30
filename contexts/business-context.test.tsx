import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { BusinessProvider, useBusinessContext } from './business-context'

const api = vi.hoisted(() => ({
  list: {} as Record<string, unknown>,
  details: {} as Record<string, unknown>,
}))

vi.mock('@/features/business/api', () => ({
  useGetMyBusinessesQuery: () => api.list,
  useGetBusinessQuery: () => api.details,
}))
vi.mock('./tenant-context', () => ({ useTenantContext: () => ({ type: 'CONSUMER' }) }))

function Probe() {
  const { role, permissions, loadError } = useBusinessContext()
  return (
    <p>
      {role ?? 'none'}|{permissions.join(',')}|{loadError ? 'failed' : 'ok'}
    </p>
  )
}

const mount = () =>
  render(
    <BusinessProvider>
      <Probe />
    </BusinessProvider>,
  )

describe('business context', () => {
  it('knows a member’s role from the list before the details arrive', () => {
    api.list = {
      data: [
        {
          id: 'b1',
          viewerRole: 'MODERATOR',
          viewerPermissions: ['business:manage_deals'],
        },
      ],
      refetch: vi.fn(),
    }
    api.details = { currentData: undefined }
    mount()
    expect(screen.getByText('MODERATOR|business:manage_deals|ok')).toBeTruthy()
  })

  it('does not borrow the previous business’s permissions while switching', () => {
    api.list = {
      data: [{ id: 'b2', viewerRole: 'MEMBER', viewerPermissions: [] }],
      refetch: vi.fn(),
    }
    api.details = {
      data: { viewerRole: 'OWNER', viewerPermissions: ['business:manage'] },
      currentData: undefined,
    }
    mount()
    expect(screen.getByText('MEMBER||ok')).toBeTruthy()
  })

  it('reports a list that never loaded', () => {
    api.list = {
      data: undefined,
      isError: true,
      error: { status: 500 },
      refetch: vi.fn(),
    }
    api.details = {}
    mount()
    expect(screen.getByText('none||failed')).toBeTruthy()
  })
})
