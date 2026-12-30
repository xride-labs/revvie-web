'use client'

import * as React from 'react'

import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  SectionHeader,
  describeError,
} from '@/components/patterns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import { useGetListingOffersQuery, useUpdateListingOfferMutation } from '@/features/offers/api'
import type { ListingOffer, OfferUpdateStatus } from '@/features/offers/schemas'
import { OFFER_STATUS_META, counterNote, sellerActionsFor } from '@/features/offers/status'
import { initials } from '@/shared/lib/initials'

import { countLabel, formatListedDate, formatPrice, metaLine } from '../../_lib/format'

const ACTION_LABEL: Record<OfferUpdateStatus, string> = {
  ACCEPTED: 'Accept',
  REJECTED: 'Decline',
  DEAL_DONE: 'Deal done',
  NEGOTIATING: 'Negotiate',
  WITHDRAWN: 'Withdraw',
  EXPIRED: 'Expire',
}

const ACTION_DONE: Partial<Record<OfferUpdateStatus, string>> = {
  ACCEPTED: 'Offer accepted. Contact the buyer to arrange the sale.',
  REJECTED: 'Offer declined',
  DEAL_DONE: 'Deal done. The listing is now marked as sold.',
}

/** Actions that need a confirm step: declining is final, deal done closes the listing. */
const CONFIRM: Partial<Record<OfferUpdateStatus, { title: string; description: string; confirm: string; destructive?: boolean }>> = {
  REJECTED: {
    title: 'Decline this offer?',
    description: 'The buyer is told it was declined. They can send a new offer while the listing is for sale.',
    confirm: 'Decline offer',
    destructive: true,
  },
  DEAL_DONE: {
    title: 'Mark the deal as done?',
    description: 'The listing is marked as sold and leaves the marketplace.',
    confirm: 'Deal done',
  },
}

/**
 * Every offer on the seller's listing (`GET /marketplace/:id/offers`, seller-only), highest
 * first, with the transitions the backend allows for each status.
 */
export function SellerOffers({ listingId, currency }: { listingId: string; currency: string }) {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useGetListingOffersQuery(listingId)
  const [updateOffer, { isLoading: updating }] = useUpdateListingOfferMutation()
  const [pending, setPending] = React.useState<{ offer: ListingOffer; status: OfferUpdateStatus } | null>(null)
  const [working, setWorking] = React.useState<string | null>(null)

  const run = async (offer: ListingOffer, status: OfferUpdateStatus) => {
    setWorking(`${offer.id}:${status}`)
    try {
      await updateOffer({ listingId, offerId: offer.id, status }).unwrap()
      toast.success(ACTION_DONE[status] ?? 'Offer updated')
      setPending(null)
    } catch (err) {
      toast.error("Couldn't update the offer", {
        description: describeError(err).message ?? 'Check your connection and try again.',
      })
    } finally {
      setWorking(null)
    }
  }

  const choose = (offer: ListingOffer, status: OfferUpdateStatus) => {
    if (CONFIRM[status]) setPending({ offer, status })
    else void run(offer, status)
  }

  const summary = data
    ? metaLine(
        countLabel(data.summary.totalOffers, 'offer'),
        data.summary.highestOffer !== null
          ? `highest ${formatPrice(data.summary.highestOffer, currency)}`
          : null,
      )
    : undefined

  const confirmCopy = pending ? CONFIRM[pending.status] : undefined

  return (
    <section aria-labelledby="listing-offers" className="flex flex-col gap-3">
      <SectionHeader id="listing-offers" title="Offers" description={summary} />

      {isLoading ? (
        <Card padding="none" className="divide-y divide-hairline" aria-busy>
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 p-4">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-40 rounded-[8px]" />
                <Skeleton className="h-3 w-24 rounded-[6px]" />
              </div>
            </div>
          ))}
        </Card>
      ) : isError ? (
        <ErrorState what="load offers" error={error} onRetry={refetch} retrying={isFetching} />
      ) : !data || data.offers.length === 0 ? (
        <EmptyState
          title="No offers yet"
          description="When a buyer sends an offer, it shows up here and in the Revvie app."
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <ul className="divide-y divide-hairline">
            {data.offers.map((offer) => {
              const meta = OFFER_STATUS_META[offer.status]
              const actions = sellerActionsFor(offer.status)
              const buyerName = offer.buyer?.name || offer.buyer?.username || 'A buyer'
              // Accepting takes the buyer's figure and drops an untaken counter.
              const countered =
                offer.status === 'NEGOTIATING' && offer.counterAmount != null
              const note = counterNote(offer.message)
              return (
                <li
                  key={offer.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Avatar className="size-10 shrink-0">
                      {offer.buyer?.avatar && <AvatarImage src={offer.buyer.avatar} alt="" />}
                      <AvatarFallback>{initials(buyerName)}</AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="type-title-sm text-text-primary">{buyerName}</p>
                        <Badge tone={meta.tone} size="sm">
                          {meta.label}
                        </Badge>
                      </div>
                      <p className="type-caption text-text-muted">
                        {formatListedDate(offer.updatedAt ?? offer.createdAt)}
                      </p>
                      {note && (
                        <p className="mt-1 line-clamp-3 type-body-dense text-text-secondary">
                          {note}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col sm:min-w-28 sm:text-right">
                    <p className="type-metric text-text-primary">
                      {offer.offeredPrice !== null
                        ? formatPrice(offer.offeredPrice, currency)
                        : '—'}
                    </p>
                    {countered && (
                      <p className="type-caption text-text-secondary">
                        Your counter {formatPrice(offer.counterAmount!, currency)}
                      </p>
                    )}
                  </div>
                  {actions.length > 0 && (
                    <div className="flex gap-2 sm:justify-end">
                      {actions.map((status) => {
                        // With a counter out, "Accept" has to say which figure it takes.
                        const label =
                          status === 'ACCEPTED' && countered && offer.offeredPrice !== null
                            ? `Accept ${formatPrice(offer.offeredPrice, currency)}`
                            : ACTION_LABEL[status]
                        return (
                          <Button
                            key={status}
                            size="sm"
                            variant={status === 'REJECTED' ? 'ghost' : 'secondary'}
                            onClick={() => choose(offer, status)}
                            loading={working === `${offer.id}:${status}` && !CONFIRM[status]}
                            disabled={updating}
                            aria-label={`${label} offer from ${buyerName}`}
                          >
                            {label}
                          </Button>
                        )
                      })}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open) setPending(null)
        }}
        title={confirmCopy?.title ?? ''}
        description={confirmCopy?.description}
        confirmLabel={confirmCopy?.confirm}
        destructive={confirmCopy?.destructive}
        loading={updating}
        onConfirm={() => pending && run(pending.offer, pending.status)}
      />
    </section>
  )
}
