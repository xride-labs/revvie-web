import { describe, expect, it, vi } from 'vitest'

import type { CreateListingInput } from '@/features/marketplace/schemas'

import { PublishError, publishListing, type PendingPhoto, type PublishSteps } from './publish-listing'

const input: CreateListingInput = {
  title: 'Rynox Storm Evo jacket',
  description: 'Worn twice, size L.',
  price: 9000,
  currency: 'INR',
  category: 'Gear',
  condition: 'Like New',
  locationLabel: 'Pune',
  allowBids: true,
  visibility: 'PUBLIC',
}

const photo = (id: string): PendingPhoto => ({ id, file: new File(['x'], `${id}.jpg`) })

function makeSteps(overrides: Partial<PublishSteps> = {}): PublishSteps {
  return {
    createListing: vi.fn(async () => ({ id: 'listing-1' })),
    uploadPhoto: vi.fn(async () => undefined),
    publishListing: vi.fn(async () => undefined),
    ...overrides,
  }
}

const fresh = { draftId: null, uploadedPhotoIds: [] }

describe('publishListing', () => {
  it('creates an ACTIVE listing in one call when there are no photos', async () => {
    const steps = makeSteps()
    const result = await publishListing({ input, photos: [], state: fresh, steps })
    expect(result).toEqual({ listingId: 'listing-1' })
    expect(steps.createListing).toHaveBeenCalledWith({ ...input, status: 'ACTIVE' })
    expect(steps.uploadPhoto).not.toHaveBeenCalled()
    expect(steps.publishListing).not.toHaveBeenCalled()
  })

  it('creates a draft, uploads photos in order, then publishes', async () => {
    const steps = makeSteps()
    const progress = vi.fn()
    const photos = [photo('a'), photo('b')]
    await publishListing({ input, photos, state: fresh, steps, onProgress: progress })

    expect(steps.createListing).toHaveBeenCalledWith({ ...input, status: 'DRAFT' })
    expect(vi.mocked(steps.uploadPhoto).mock.calls.map((c) => c[1])).toEqual([
      photos[0].file,
      photos[1].file,
    ])
    const [listingId, data] = vi.mocked(steps.publishListing).mock.calls[0]
    expect(listingId).toBe('listing-1')
    expect(data).toMatchObject({ status: 'ACTIVE', title: input.title, price: 9000 })
    expect(data).not.toHaveProperty('images')
    expect(progress.mock.calls.map((c) => c[0].stage)).toEqual([
      'creating',
      'uploading',
      'uploading',
      'publishing',
    ])
  })

  it('reports how far it got when a photo upload fails', async () => {
    const steps = makeSteps({
      uploadPhoto: vi.fn(async (_id: string, file: File) => {
        if (file.name === 'b.jpg') throw new Error('413')
      }),
    })
    const error = await publishListing({
      input,
      photos: [photo('a'), photo('b'), photo('c')],
      state: fresh,
      steps,
    }).catch((e) => e)

    expect(error).toBeInstanceOf(PublishError)
    expect(error.stage).toBe('uploading')
    expect(error.state).toEqual({ draftId: 'listing-1', uploadedPhotoIds: ['a'] })
    expect(steps.publishListing).not.toHaveBeenCalled()
  })

  it('resumes from the saved state without creating a second listing', async () => {
    const steps = makeSteps()
    await publishListing({
      input: { ...input, title: 'Edited title' },
      photos: [photo('a'), photo('b')],
      state: { draftId: 'draft-9', uploadedPhotoIds: ['a'] },
      steps,
    })
    expect(steps.createListing).not.toHaveBeenCalled()
    expect(steps.uploadPhoto).toHaveBeenCalledTimes(1)
    expect(vi.mocked(steps.uploadPhoto).mock.calls[0][0]).toBe('draft-9')
    expect(vi.mocked(steps.publishListing).mock.calls[0][1]).toMatchObject({
      title: 'Edited title',
      status: 'ACTIVE',
    })
  })

  it('keeps the draft when the final publish is refused (e.g. the free listing limit)', async () => {
    const steps = makeSteps({
      publishListing: vi.fn(async () => {
        throw { status: 403, message: 'Free users can only keep 3 active listings.' }
      }),
    })
    const error = await publishListing({
      input,
      photos: [photo('a')],
      state: fresh,
      steps,
    }).catch((e) => e)
    expect(error.stage).toBe('publishing')
    expect(error.state).toEqual({ draftId: 'listing-1', uploadedPhotoIds: ['a'] })
  })
})
