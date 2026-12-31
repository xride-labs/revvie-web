import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { businessDetailsSchema } from '@/entities/business/model'

const getBusiness = vi.fn()
vi.mock('@/core/auth/session', () => ({ getSession: vi.fn(async () => ({ user: {} })) }))
vi.mock('@/features/business/server', () => ({
  getBusiness: (id: string) => getBusiness(id),
}))
vi.mock('@/components/share/open-in-app-button', () => ({ OpenInAppButton: () => null }))

const { default: BusinessProfilePage } = await import('./page')

const row = {
  id: 'b1',
  ownerId: 'u1',
  displayName: 'Torque Garage',
  slug: 'torque-garage',
  verification: 'APPROVED',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
}

async function show() {
  render(await BusinessProfilePage({ params: Promise.resolve({ id: 'b1' }) }))
}

describe('public business page', () => {
  beforeEach(() => getBusiness.mockReset())

  it('shows the seller details the server sends', async () => {
    // Through the schema, as the server gateway does: it drops fields it does not name.
    getBusiness.mockResolvedValue(
      businessDetailsSchema.parse({
        ...row,
        legalName: 'Torque Garage LLP',
        gstin: '29ABCDE1234F1Z5',
        grievanceContact: 'Asha, asha@example.com',
      }),
    )
    await show()

    expect(screen.getByRole('heading', { name: 'Seller details' })).toBeInTheDocument()
    expect(screen.getByText('Torque Garage LLP')).toBeInTheDocument()
    expect(screen.getByText('29ABCDE1234F1Z5')).toBeInTheDocument()
    expect(screen.getByText('Asha, asha@example.com')).toBeInTheDocument()
    expect(screen.queryByText('Udyam number')).not.toBeInTheDocument()
  })

  it('has no empty contact or seller sections', async () => {
    getBusiness.mockResolvedValue(businessDetailsSchema.parse(row))
    await show()

    expect(screen.queryByRole('heading', { name: 'Seller details' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Contact' })).not.toBeInTheDocument()
  })
})
