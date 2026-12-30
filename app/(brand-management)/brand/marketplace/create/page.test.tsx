import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import BrandCreateListingPage from './page'

const api = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  upload: vi.fn(),
  reverse: vi.fn(),
  search: vi.fn(),
  push: vi.fn(),
  business: {} as Record<string, unknown>,
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: api.push, back: vi.fn() }),
  usePathname: () => '/brand/marketplace/create',
}))
vi.mock('@/components/brand/brand-page', () => ({
  BrandPage: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  BrandPageGate: ({ children }: { children: (a: unknown) => React.ReactNode }) =>
    children({ business: api.business, businessId: 'biz', viewer: {} }),
}))
vi.mock('@/components/brand/brand-access', () => ({ isBusinessOwner: () => true }))
vi.mock('@/features/marketplace/api', () => ({
  useCreateListingMutation: () => [api.create],
  useUpdateListingMutation: () => [api.update],
}))
vi.mock('@/features/media/api', () => ({
  useUploadListingImageMutation: () => [api.upload],
}))
vi.mock('@/features/marketplace/prepare-image', async (actual) => ({
  ...(await actual<typeof import('@/features/marketplace/prepare-image')>()),
  preparePhotoForUpload: vi.fn(async () => 'data:image/jpeg;base64,small'),
}))
vi.mock('@/features/places/api', () => ({
  useLazyPlacesSearchQuery: () => [api.search, {}],
  useLazyPlacesReverseQuery: () => [api.reverse],
}))

const ok = <T,>(value: T) => ({ unwrap: () => Promise.resolve(value) })

function fill() {
  fireEvent.change(screen.getByLabelText('Title'), {
    target: { value: 'Touring jacket' },
  })
  fireEvent.change(screen.getByLabelText('Price (₹)'), { target: { value: '4000' } })
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Category' }), {
    key: 'ArrowDown',
  })
  fireEvent.click(screen.getByRole('option', { name: 'Gear' }))
}

describe('brand new listing', () => {
  beforeEach(() => {
    for (const fn of [api.create, api.update, api.upload, api.push, api.reverse])
      fn.mockReset()
    api.create.mockReturnValue(ok({ listing: { id: 'l1' } }))
    api.update.mockReturnValue(ok({}))
    api.upload.mockReturnValue(ok({}))
    api.reverse.mockReturnValue(
      ok({ place: { label: 'Baner, Pune', city: 'Pune', lat: 18.56, lng: 73.78 } }),
    )
    api.business = { id: 'biz', latitude: 18.55912, longitude: 73.77683, city: 'Pune' }
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('starts from the shop pin and sends coordinates', async () => {
    render(<BrandCreateListingPage />)
    expect(await screen.findByText('Baner, Pune')).toBeInTheDocument()
    fill()
    fireEvent.click(screen.getByRole('button', { name: 'Publish listing' }))

    await waitFor(() => expect(api.create).toHaveBeenCalled())
    expect(api.create.mock.calls[0][0]).toMatchObject({
      locationLabel: 'Baner, Pune',
      city: 'Pune',
      latitude: 18.56,
      longitude: 73.78,
      status: 'ACTIVE',
    })
  })

  it('leaves the seller in charge when the shop lookup answers late', async () => {
    let answer: (value: unknown) => void = () => undefined
    api.reverse.mockReturnValue({
      unwrap: () =>
        new Promise((resolve) => {
          answer = resolve
        }),
    })
    render(<BrandCreateListingPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Change location' }))
    await act(async () =>
      answer({ place: { label: 'Baner, Pune', city: 'Pune', lat: 18.56, lng: 73.78 } }),
    )

    expect(screen.getByRole('combobox', { name: 'Location' })).toBeInTheDocument()
    expect(screen.queryByText('Baner, Pune')).not.toBeInTheDocument()
  })

  it('will not publish without a place', async () => {
    api.business = { id: 'biz', latitude: null, longitude: null, city: null }
    render(<BrandCreateListingPage />)
    fill()
    fireEvent.click(screen.getByRole('button', { name: 'Publish listing' }))

    expect(await screen.findByText('Choose where the item is')).toBeInTheDocument()
    expect(api.create).not.toHaveBeenCalled()
  })

  it('saves a draft, uploads shrunk photos, and only then publishes', async () => {
    const order: string[] = []
    api.create.mockImplementation((body: { status: string }) => {
      order.push(`create ${body.status}`)
      return ok({ listing: { id: 'l1' } })
    })
    api.upload.mockImplementation((body: { file: string }) => {
      order.push(`upload ${body.file}`)
      return ok({})
    })
    api.update.mockImplementation((body: { data: { status: string } }) => {
      order.push(`update ${body.data.status}`)
      return ok({})
    })
    const { container } = render(<BrandCreateListingPage />)
    await screen.findByText('Baner, Pune')
    fill()
    fireEvent.change(container.querySelector('input[type="file"]')!, {
      target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Publish listing' }))

    await waitFor(() => expect(api.push).toHaveBeenCalledWith('/brand/marketplace'))
    expect(order).toEqual([
      'create DRAFT',
      'upload data:image/jpeg;base64,small',
      'update ACTIVE',
    ])
  })

  it('stays unpublished and offers a retry when a photo fails', async () => {
    api.upload.mockReturnValue({ unwrap: () => Promise.reject({ status: 500 }) })
    const { container } = render(<BrandCreateListingPage />)
    await screen.findByText('Baner, Pune')
    fill()
    fireEvent.change(container.querySelector('input[type="file"]')!, {
      target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Publish listing' }))

    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(api.update).not.toHaveBeenCalled()
  })
})
