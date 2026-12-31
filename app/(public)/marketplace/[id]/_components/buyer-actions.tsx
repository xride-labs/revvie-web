'use client'

import * as React from 'react'
import Link from 'next/link'
import { EnvelopeSimpleIcon, HandshakeIcon } from '@phosphor-icons/react'

import { ConfirmDialog, describeError } from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/sonner'
import { useUpdateListingOfferMutation } from '@/features/offers/api'
import type { ListingOffer } from '@/features/offers/schemas'
import {
  OFFER_STATUS_META,
  buyerCanWithdraw,
  canSendOffer,
  counterNote,
  isLiveOffer,
} from '@/features/offers/status'

import { formatPrice } from '../../_lib/format'
import type { ListingView } from '../_lib/listing-view'
import { OfferDialog } from './offer-dialog'

/**
 * Actions for anyone who is not the seller.
 * - Signed out: contact the seller by email (no account needed); sign in to make an offer.
 * - Signed in: make / change / withdraw an offer, accept the seller's counter, and contact the
 *   seller.
 * `canContact` is false for listings the public route hides (club-only), because the
 * anonymous email relay only serves public listings.
 */
export function BuyerActions({
  listing,
  signedIn,
  myOffer,
  canContact,
  onContact,
}: {
  listing: ListingView
  signedIn: boolean
  myOffer: ListingOffer | null
  canContact: boolean
  onContact: () => void
}) {
  const [offerOpen, setOfferOpen] = React.useState(false)
  const [withdrawOpen, setWithdrawOpen] = React.useState(false)
  const [updateOffer, { isLoading: withdrawing }] = useUpdateListingOfferMutation()
  const [acceptOffer, { isLoading: accepting }] = useUpdateListingOfferMutation()

  const active = listing.status === 'ACTIVE'
  const offersAllowed = canSendOffer({
    isSeller: false,
    allowBids: listing.allowBids,
    listingStatus: listing.status,
  })
  const contactAllowed = canContact && active

  const withdraw = async () => {
    if (!myOffer) return
    try {
      await updateOffer({
        listingId: listing.id,
        offerId: myOffer.id,
        status: 'WITHDRAWN',
      }).unwrap()
      toast.success('Offer withdrawn')
      setWithdrawOpen(false)
    } catch (error) {
      toast.error("Couldn't withdraw the offer", {
        description: describeError(error).message ?? 'Check your connection and try again.',
      })
    }
  }

  const counter = myOffer?.counterAmount ?? null
  const counterOpen = active && myOffer?.status === 'NEGOTIATING' && counter !== null

  const acceptCounter = async () => {
    if (!myOffer || counter === null) return
    try {
      await acceptOffer({
        listingId: listing.id,
        offerId: myOffer.id,
        status: 'ACCEPTED',
        // The server refuses if the seller has changed it since this screen loaded.
        counterAmount: counter,
      }).unwrap()
      toast.success('Counter accepted', {
        description: 'Contact the seller to arrange payment and pickup.',
      })
    } catch (error) {
      toast.error("Couldn't accept the counter", {
        description: describeError(error).message ?? 'Check your connection and try again.',
      })
    }
  }

  const contactButton = contactAllowed ? (
    <Button
      variant={signedIn && ((offersAllowed && !myOffer) || counterOpen) ? 'secondary' : 'default'}
      fullWidth
      onClick={onContact}
    >
      <EnvelopeSimpleIcon aria-hidden />
      Contact seller
    </Button>
  ) : null

  if (!signedIn) {
    return (
      <div className="flex flex-col gap-2">
        {contactButton}
        {offersAllowed && (
          <Button asChild variant="secondary" fullWidth>
            <Link href={`/login?next=${encodeURIComponent(`/marketplace/${listing.id}`)}`}>
              Sign in to make an offer
            </Link>
          </Button>
        )}
        <AvailabilityNote listing={listing} offersAllowed={offersAllowed} />
      </div>
    )
  }

  const meta = myOffer
    ? counterOpen
      ? ({ label: 'Countered', tone: 'warning' } as const)
      : OFFER_STATUS_META[myOffer.status]
    : null
  const note = myOffer ? counterNote(myOffer.message) : null
  const money = (amount: number | null) =>
    amount !== null ? formatPrice(amount, listing.currency) : '—'

  return (
    <div className="flex flex-col gap-3">
      {myOffer && meta ? (
        <div className="flex flex-col gap-3 rounded-lg bg-elevated p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="type-label text-text-muted">
              {counterOpen ? 'Seller’s counter' : 'Your offer'}
            </p>
            <Badge tone={meta.tone} size="sm">
              {meta.label}
            </Badge>
          </div>
          <p className="type-metric text-text-primary">
            {money(counterOpen ? counter : myOffer.offeredPrice)}
          </p>
          {counterOpen && (
            <p className="type-caption text-text-secondary">
              You offered {money(myOffer.offeredPrice)}
            </p>
          )}
          {note && <p className="line-clamp-3 type-body-dense text-text-secondary">{note}</p>}
          {myOffer.status === 'ACCEPTED' && (
            <p className="type-body-dense text-text-secondary">
              {counter !== null && counter === myOffer.offeredPrice
                ? 'You accepted the counter.'
                : 'The seller accepted.'}{' '}
              Contact the seller to arrange payment and pickup.
            </p>
          )}
          {counterOpen && (
            <Button
              fullWidth
              loading={accepting}
              loadingText="Sending"
              disabled={withdrawing}
              onClick={acceptCounter}
            >
              Accept {money(counter)}
            </Button>
          )}
          {(offersAllowed || buyerCanWithdraw(myOffer.status)) && (
            <div className="flex flex-wrap gap-2">
              {offersAllowed && (
                <Button variant="secondary" size="sm" onClick={() => setOfferOpen(true)}>
                  {isLiveOffer(myOffer.status) ? 'Change offer' : 'Make a new offer'}
                </Button>
              )}
              {buyerCanWithdraw(myOffer.status) && (
                <Button variant="ghost" size="sm" onClick={() => setWithdrawOpen(true)}>
                  Withdraw
                </Button>
              )}
            </div>
          )}
        </div>
      ) : (
        offersAllowed && (
          <Button fullWidth onClick={() => setOfferOpen(true)}>
            <HandshakeIcon aria-hidden />
            Make an offer
          </Button>
        )
      )}
      {contactButton}
      <AvailabilityNote listing={listing} offersAllowed={offersAllowed} />

      {offersAllowed && (
        <OfferDialog
          open={offerOpen}
          onOpenChange={setOfferOpen}
          listingId={listing.id}
          askingPrice={listing.price}
          currency={listing.currency}
          current={myOffer}
          changing={!!myOffer && isLiveOffer(myOffer.status)}
        />
      )}
      <ConfirmDialog
        open={withdrawOpen}
        onOpenChange={setWithdrawOpen}
        title="Withdraw your offer?"
        description="The seller is told it is withdrawn. You can make a new offer later while the listing is for sale."
        confirmLabel="Withdraw offer"
        destructive
        loading={withdrawing}
        onConfirm={withdraw}
      />
    </div>
  )
}

function AvailabilityNote({
  listing,
  offersAllowed,
}: {
  listing: ListingView
  offersAllowed: boolean
}) {
  let note: string | null = null
  if (listing.status === 'SOLD') note = 'This item has sold.'
  else if (listing.status !== 'ACTIVE') note = 'This listing is not for sale right now.'
  else if (!offersAllowed && !listing.allowBids) note = 'The seller is not taking offers on this listing.'
  if (!note) return null
  return <p className="type-body-dense text-text-secondary">{note}</p>
}
