import type { CreateListingInput, UpdateListingInput } from '@/features/marketplace/schemas'

/**
 * Publishing a listing with photos takes several calls, and any of them can fail:
 *
 *   1. POST /marketplace            create it as a DRAFT (drafts are invisible to buyers and
 *                                   do not count toward the free-plan listing limit);
 *   2. POST /media/upload/listing/:id   once per photo, in order (the backend appends each
 *                                   URL to the listing, first photo = cover);
 *   3. PATCH /marketplace/:id       write the final fields and set status ACTIVE.
 *
 * The caller keeps `draftId` and the ids of uploaded photos between attempts, so "Try
 * again" resumes where it stopped instead of creating a second listing or uploading a photo
 * twice. With no photos it is a single POST with status ACTIVE.
 */

export interface PendingPhoto {
  /** Stable client id (not the file name: two files can share one). */
  id: string
  file: File
}

export interface PublishSteps {
  createListing: (input: CreateListingInput & { status?: 'ACTIVE' | 'DRAFT' }) => Promise<{ id: string }>
  uploadPhoto: (listingId: string, file: File) => Promise<void>
  publishListing: (listingId: string, data: UpdateListingInput) => Promise<void>
}

export interface PublishProgress {
  stage: 'creating' | 'uploading' | 'publishing'
  /** 1-based photo number while uploading. */
  photo?: number
  photos?: number
}

export interface PublishState {
  draftId: string | null
  uploadedPhotoIds: string[]
}

export class PublishError extends Error {
  constructor(
    readonly stage: PublishProgress['stage'],
    readonly state: PublishState,
    readonly reason: unknown,
  ) {
    super(`Publishing failed while ${stage}`)
    this.name = 'PublishError'
  }
}

export async function publishListing({
  input,
  photos,
  state,
  steps,
  onProgress,
}: {
  input: CreateListingInput
  photos: PendingPhoto[]
  state: PublishState
  steps: PublishSteps
  onProgress?: (progress: PublishProgress) => void
}): Promise<{ listingId: string }> {
  let draftId = state.draftId
  const uploaded = [...state.uploadedPhotoIds]

  if (!draftId && photos.length === 0) {
    onProgress?.({ stage: 'creating' })
    try {
      const { id } = await steps.createListing({ ...input, status: 'ACTIVE' })
      return { listingId: id }
    } catch (cause) {
      throw new PublishError('creating', { draftId: null, uploadedPhotoIds: [] }, cause)
    }
  }

  if (!draftId) {
    onProgress?.({ stage: 'creating' })
    try {
      draftId = (await steps.createListing({ ...input, status: 'DRAFT' })).id
    } catch (cause) {
      throw new PublishError('creating', { draftId: null, uploadedPhotoIds: [] }, cause)
    }
  }

  const remaining = photos.filter((photo) => !uploaded.includes(photo.id))
  for (const photo of remaining) {
    onProgress?.({
      stage: 'uploading',
      photo: uploaded.length + 1,
      photos: photos.length,
    })
    try {
      await steps.uploadPhoto(draftId, photo.file)
    } catch (cause) {
      throw new PublishError('uploading', { draftId, uploadedPhotoIds: uploaded }, cause)
    }
    uploaded.push(photo.id)
  }

  onProgress?.({ stage: 'publishing' })
  try {
    // Re-send the fields: the form may have been edited between a failed attempt and this one.
    // `images` is left out on purpose, the upload route already stored them in order.
    const { images: _images, clubId: _clubId, visibility: _visibility, ...fields } = input
    await steps.publishListing(draftId, { ...fields, status: 'ACTIVE' })
  } catch (cause) {
    throw new PublishError('publishing', { draftId, uploadedPhotoIds: uploaded }, cause)
  }

  return { listingId: draftId }
}
