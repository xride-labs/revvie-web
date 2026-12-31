'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'

import { ConfirmDialog, describeError } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/sonner'
import { useAppDispatch } from '@/core/store/hooks'
import {
  marketplaceApiSlice,
  useDeleteListingMutation,
  useUpdateListingMutation,
} from '@/features/marketplace/api'

import type { ListingView } from '../_lib/listing-view'

type StatusChange = 'ACTIVE' | 'SOLD' | 'INACTIVE'

const STATUS_DONE: Record<StatusChange, string> = {
  ACTIVE: 'Listing is live',
  SOLD: 'Marked as sold',
  INACTIVE: 'Listing hidden',
}

/**
 * The seller's own listing: status changes (`PATCH /marketplace/:id` with `status`) and
 * delete (`DELETE /marketplace/:id`). Publishing or re-showing a listing goes through the
 * backend's free-plan active-listing limit; its message is shown as-is when it applies.
 * There is no web edit form yet (see the marketplace track report), so no Edit button.
 */
export function SellerControls({
  listing,
  onDeleted,
}: {
  listing: ListingView
  onDeleted?: () => void
}) {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const [updateListing, { isLoading: updating, originalArgs }] = useUpdateListingMutation()
  const [deleteListing, { isLoading: deleting }] = useDeleteListingMutation()
  const [confirm, setConfirm] = React.useState<'sold' | 'delete' | null>(null)
  const pendingStatus = updating ? originalArgs?.data.status : undefined

  const setStatus = async (status: StatusChange) => {
    try {
      await updateListing({ listingId: listing.id, data: { status } }).unwrap()
      // The card follows at once: the refetch that confirms it can take seconds.
      dispatch(
        marketplaceApiSlice.util.updateQueryData('getListing', listing.id, (draft) => {
          draft.listing.status = status
        }),
      )
      toast.success(STATUS_DONE[status])
      setConfirm(null)
    } catch (error) {
      toast.error("Couldn't update the listing", {
        description: describeError(error).message ?? 'Check your connection and try again.',
      })
    }
  }

  const remove = async () => {
    try {
      await deleteListing(listing.id).unwrap()
      onDeleted?.()
      toast.success('Listing deleted')
      setConfirm(null)
      router.push('/marketplace')
    } catch (error) {
      toast.error("Couldn't delete the listing", {
        description: describeError(error).message ?? 'Check your connection and try again.',
      })
    }
  }

  const status = listing.status

  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-dense text-text-secondary">
        {status === 'ACTIVE' && 'This is your listing. Buyers can see it and send offers.'}
        {status === 'DRAFT' && 'This is your draft. Only you can see it until you publish it.'}
        {status === 'INACTIVE' && 'This listing is hidden. Only you can see it.'}
        {status === 'SOLD' && 'You marked this listing as sold.'}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {status === 'ACTIVE' && (
          <>
            <Button onClick={() => setConfirm('sold')}>Mark as sold</Button>
            <Button
              variant="secondary"
              onClick={() => setStatus('INACTIVE')}
              loading={pendingStatus === 'INACTIVE'}
              loadingText="Hiding"
            >
              Hide listing
            </Button>
          </>
        )}
        {status === 'DRAFT' && (
          <Button
            onClick={() => setStatus('ACTIVE')}
            loading={pendingStatus === 'ACTIVE'}
            loadingText="Publishing"
          >
            Publish listing
          </Button>
        )}
        {(status === 'INACTIVE' || status === 'SOLD') && (
          <Button
            variant="secondary"
            onClick={() => setStatus('ACTIVE')}
            loading={pendingStatus === 'ACTIVE'}
            loadingText="Relisting"
          >
            {status === 'SOLD' ? 'Relist' : 'Show listing again'}
          </Button>
        )}
        <Button variant="destructive-soft" onClick={() => setConfirm('delete')}>
          Delete listing
        </Button>
      </div>

      <ConfirmDialog
        open={confirm === 'sold'}
        onOpenChange={(open) => setConfirm(open ? 'sold' : null)}
        title="Mark as sold?"
        description="The listing leaves the marketplace and buyers can no longer send offers. You can relist it later."
        confirmLabel="Mark as sold"
        loading={pendingStatus === 'SOLD'}
        onConfirm={() => setStatus('SOLD')}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onOpenChange={(open) => setConfirm(open ? 'delete' : null)}
        title="Delete this listing?"
        description="The listing and every offer on it are removed for good."
        confirmLabel="Delete listing"
        destructive
        loading={deleting}
        onConfirm={remove}
      />
    </div>
  )
}
