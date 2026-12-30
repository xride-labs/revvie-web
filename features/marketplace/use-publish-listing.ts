'use client'

import * as React from 'react'

import { describeError } from '@/components/patterns/error-state'

import { useCreateListingMutation, useUpdateListingMutation } from './api'
import { preparePhotoForUpload } from './prepare-image'
import {
  PublishError,
  publishListing,
  type PendingPhoto,
  type PublishProgress,
  type PublishState,
} from './publish-listing'
import type { CreateListingInput } from './schemas'

const FAILURE_TITLE: Record<PublishProgress['stage'], string> = {
  creating: "Couldn't save the listing",
  uploading: "Couldn't upload every photo",
  publishing: "Couldn't publish the listing",
}

function progressLabel(progress: PublishProgress | null): string {
  if (progress?.stage === 'uploading') {
    return `Uploading photo ${progress.photo} of ${progress.photos}`
  }
  return progress?.stage === 'creating' ? 'Saving listing' : 'Publishing'
}

function failureText(stage: PublishProgress['stage'], error: unknown): string {
  const { message, status } = describeError(error)
  const detail = message && (status === undefined || status < 500) ? message : null
  if (stage === 'creating') {
    return detail ?? 'Nothing was saved. Check your connection and try again.'
  }
  return `${detail ? `${detail} ` : ''}Your listing is saved as a draft that only you can see. Try again to finish publishing it.`
}

/**
 * The publish flow both listing forms share: draft, shrink and upload the photos, then
 * publish (see `./publish-listing`). Keeps what already succeeded, so a retry resumes.
 * `uploadPhoto` comes from the page, since a feature may not import the media feature.
 */
export function usePublishListing(
  uploadPhoto: (listingId: string, dataUrl: string) => Promise<unknown>,
) {
  const [createListing] = useCreateListingMutation()
  const [updateListing] = useUpdateListingMutation()
  const [state, setState] = React.useState<PublishState>({
    draftId: null,
    uploadedPhotoIds: [],
  })
  const [progress, setProgress] = React.useState<PublishProgress | null>(null)
  const [failure, setFailure] = React.useState<{
    stage: PublishProgress['stage']
    error: unknown
  } | null>(null)
  const running = React.useRef(false)

  /** The listing id, or null when it failed (see `failure`) or is already running. */
  const publish = async (
    input: CreateListingInput,
    photos: PendingPhoto[],
  ): Promise<string | null> => {
    if (running.current) return null
    running.current = true
    setFailure(null)
    setProgress({ stage: 'creating' })
    try {
      const { listingId } = await publishListing({
        input,
        photos,
        state,
        onProgress: setProgress,
        steps: {
          createListing: async (body) => {
            const { listing } = await createListing(body).unwrap()
            return { id: listing.id }
          },
          uploadPhoto: async (listingId, file) => {
            await uploadPhoto(listingId, await preparePhotoForUpload(file))
          },
          publishListing: async (listingId, data) => {
            await updateListing({ listingId, data }).unwrap()
          },
        },
      })
      // Stays busy while the page moves on, so it cannot be sent twice.
      return listingId
    } catch (error) {
      running.current = false
      setProgress(null)
      if (error instanceof PublishError) {
        setState(error.state)
        setFailure({ stage: error.stage, error: error.reason })
      } else {
        setFailure({ stage: 'creating', error })
      }
      return null
    }
  }

  return {
    publish,
    submitting: progress !== null,
    progressLabel: progressLabel(progress),
    draftId: state.draftId,
    uploadedPhotoIds: state.uploadedPhotoIds,
    failure: failure && {
      title: FAILURE_TITLE[failure.stage],
      description: failureText(failure.stage, failure.error),
      error: failure.error,
    },
  }
}
