'use client'

import * as React from 'react'
import Link from 'next/link'
import { FlagIcon, HeartIcon } from '@phosphor-icons/react'

import {
  ErrorState,
  KeyValueList,
  SectionHeader,
  ShareButton,
  describeError,
} from '@/components/patterns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import { useGetListingQuery, useGetPublicListingQuery } from '@/features/marketplace/api'
import type { PublicListingDetail } from '@/features/marketplace/schemas'
import { useToggleListingWishlistMutation } from '@/features/wishlist/api'
import { useAuth } from '@/lib/use-auth'
import { initials } from '@/shared/lib/initials'

import { categoryLabel } from '../../_lib/browse-params'
import { countLabel, formatListedDate, formatPrice, metaLine } from '../../_lib/format'
import {
  LISTING_STATUS_LABEL,
  fromAuthedListing,
  fromPublicListing,
  readViewerState,
  type ListingView,
} from '../_lib/listing-view'
import { BuyerActions } from './buyer-actions'
import { ContactSellerDialog } from './contact-seller-dialog'
import { DetailFrame, ListingDetailSkeleton, ListingNotFound } from './listing-detail-states'
import { ListingGallery } from './listing-gallery'
import { ReportListingDialog } from './report-dialog'
import { SellerControls } from './seller-controls'
import { SellerOffers } from './seller-offers'

/**
 * Listing detail. `initialListing` is the server-rendered public record (null when the
 * public route hides it or failed). Signed-in viewers also load `GET /marketplace/:id`,
 * which adds their offer and saved state, and lets members / the seller see club-only
 * listings and drafts.
 */
export function ListingDetail({
  listingId,
  initialListing,
}: {
  listingId: string
  initialListing: PublicListingDetail | null
}) {
  const { user, isAuthenticated, isPending: authPending } = useAuth()

  const authed = useGetListingQuery(listingId, {
    skip: authPending || !isAuthenticated,
  })
  const pub = useGetPublicListingQuery(listingId, {
    skip: !!initialListing || authPending || isAuthenticated,
  })

  // The seller deleted it here: the refetch answers 404 while the marketplace is still loading.
  const [deleted, setDeleted] = React.useState(false)

  const publicListing = initialListing ?? pub.data ?? null
  // `currentData` is the cache as it stands (a status just patched in); `data` waits for the refetch.
  const authedListing = (authed.currentData ?? authed.data)?.listing
  // A 404 for this rider is the last word (deleted or hidden since the page was rendered).
  const gone = isAuthenticated && authed.isError && describeError(authed.error).status === 404
  const view: ListingView | null = gone
    ? null
    : authedListing
      ? fromAuthedListing(authedListing, publicListing)
      : publicListing
        ? fromPublicListing(publicListing)
        : null
  const viewer = authedListing ? readViewerState(authedListing) : null
  const isSeller = !!user && !!view && view.seller.id === user.id

  if (deleted) {
    return (
      <DetailFrame>
        <ListingDetailSkeleton />
      </DetailFrame>
    )
  }

  if (!view) {
    const loading =
      authPending || authed.isLoading || pub.isLoading || (isAuthenticated && authed.isUninitialized)
    if (loading) {
      return (
        <DetailFrame>
          <ListingDetailSkeleton />
        </DetailFrame>
      )
    }
    const failure = isAuthenticated ? authed.error : pub.error
    const { status } = describeError(failure)
    if (!failure || status === 404 || status === 400) {
      return (
        <DetailFrame>
          <ListingNotFound signedIn={isAuthenticated} />
        </DetailFrame>
      )
    }
    return (
      <DetailFrame>
        <ErrorState
          variant="panel"
          what="load this listing"
          error={failure}
          onRetry={isAuthenticated ? authed.refetch : pub.refetch}
          retrying={isAuthenticated ? authed.isFetching : pub.isFetching}
        />
      </DetailFrame>
    )
  }

  return (
    <DetailFrame>
      <ListingBody
        view={view}
        signedIn={isAuthenticated}
        viewerLoading={authPending || (isAuthenticated && authed.isLoading)}
        viewerError={isAuthenticated && authed.isError ? authed.error : null}
        onRetryViewer={authed.refetch}
        retryingViewer={authed.isFetching}
        isSeller={isSeller}
        saved={viewer?.isWishlisted ?? false}
        myOffer={viewer?.offerSummary?.myOffer ?? null}
        publiclyListed={!!publicListing}
        contactDefaults={{ name: user?.name, email: user?.email }}
        onDeleted={() => setDeleted(true)}
      />
    </DetailFrame>
  )
}

function ListingBody({
  view,
  signedIn,
  viewerLoading,
  viewerError,
  onRetryViewer,
  retryingViewer,
  isSeller,
  saved,
  myOffer,
  publiclyListed,
  contactDefaults,
  onDeleted,
}: {
  view: ListingView
  signedIn: boolean
  viewerLoading: boolean
  viewerError: unknown
  onRetryViewer: () => unknown
  retryingViewer: boolean
  isSeller: boolean
  saved: boolean
  myOffer: React.ComponentProps<typeof BuyerActions>['myOffer']
  publiclyListed: boolean
  contactDefaults: { name?: string | null; email?: string | null }
  onDeleted: () => void
}) {
  const [contactOpen, setContactOpen] = React.useState(false)
  const [reportOpen, setReportOpen] = React.useState(false)
  const listed = formatListedDate(view.createdAt)
  const category = categoryLabel(view.category)
  const statusLabel = view.status !== 'ACTIVE' ? LISTING_STATUS_LABEL[view.status] : null

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <ListingGallery images={view.images} title={view.title} />
        </div>

        <aside
          aria-label="Listing summary"
          className="flex min-w-0 flex-col gap-5 rounded-lg border border-border bg-surface p-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <div className="flex flex-col gap-2">
            {(statusLabel || view.featured) && (
              <div className="flex flex-wrap items-center gap-2">
                {statusLabel ? (
                  <Badge tone={view.status === 'SOLD' ? 'neutral' : 'warning'} size="sm">
                    {statusLabel}
                  </Badge>
                ) : (
                  view.featured && (
                    <Badge tone="brand" size="sm">
                      Sponsored
                    </Badge>
                  )
                )}
              </div>
            )}
            <h1 className="type-display-sm break-words text-text-primary sm:type-display-lg">
              {view.title}
            </h1>
            <p className="type-metric-hero text-text-primary">
              {formatPrice(view.price, view.currency)}
            </p>
            <p className="type-body-dense break-words text-text-secondary">
              {metaLine(
                category,
                view.condition,
                view.locationLabel,
                listed ? `Listed ${listed}` : null,
              )}
            </p>
          </div>

          {viewerError ? (
            <ErrorState
              variant="banner"
              what={isSeller ? 'load your listing' : 'load your offer'}
              error={viewerError}
              onRetry={onRetryViewer}
              retrying={retryingViewer}
            />
          ) : viewerLoading ? (
            <div className="flex flex-col gap-2" aria-hidden>
              <Skeleton className="h-12 w-full rounded-md" />
              <Skeleton className="h-12 w-full rounded-md" />
            </div>
          ) : isSeller ? (
            <SellerControls listing={view} onDeleted={onDeleted} />
          ) : (
            <BuyerActions
              listing={view}
              signedIn={signedIn}
              myOffer={myOffer}
              canContact={publiclyListed}
              onContact={() => setContactOpen(true)}
            />
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
            {/* The canonical public page, not the /m/ app-redirect route: it shows the listing
                to anyone, on any device, without the app. */}
            <ShareButton
              url={`/marketplace/${view.id}`}
              title={view.title}
              text={`${view.title} · ${formatPrice(view.price, view.currency)} on Revvie`}
              label="Share"
              variant="secondary"
            />
            {signedIn && !isSeller && !viewerLoading && !viewerError && (
              <SaveButton listingId={view.id} saved={saved} />
            )}
            {/* Not until the viewer is known: it would ask a signed-in rider to sign in. */}
            {!isSeller &&
              !viewerLoading &&
              (signedIn ? (
                <Button variant="ghost" size="sm" className="ml-auto text-text-secondary" onClick={() => setReportOpen(true)}>
                  <FlagIcon aria-hidden />
                  Report
                </Button>
              ) : (
                <Button asChild variant="ghost" size="sm" className="ml-auto text-text-secondary">
                  <Link href={`/login?next=${encodeURIComponent(`/marketplace/${view.id}`)}`}>
                    <FlagIcon aria-hidden />
                    Sign in to report
                  </Link>
                </Button>
              ))}
          </div>

          <div className="flex items-center gap-3 border-t border-hairline pt-4">
            <Avatar className="size-11 shrink-0">
              {view.seller.avatar && <AvatarImage src={view.seller.avatar} alt="" />}
              <AvatarFallback>{initials(view.seller.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="type-label text-text-muted">Seller</p>
              <p className="truncate type-title-sm text-text-primary">
                {isSeller ? `${view.seller.name} (you)` : view.seller.name}
              </p>
              {(view.clubName || view.interestCount > 0) && (
                <p className="truncate type-caption text-text-secondary">
                  {metaLine(
                    view.clubName ? `Listed in ${view.clubName}` : null,
                    view.interestCount > 0
                      ? `${countLabel(view.interestCount, 'rider')} interested`
                      : null,
                  )}
                </p>
              )}
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-8 lg:col-start-1 lg:row-start-2">
          <section aria-labelledby="listing-description" className="flex flex-col gap-2">
            <SectionHeader id="listing-description" title="Description" />
            {view.description.trim() ? (
              <p className="max-w-[68ch] type-body break-words whitespace-pre-line text-text-secondary">
                {view.description}
              </p>
            ) : (
              <p className="type-body text-text-muted">The seller didn&apos;t add a description.</p>
            )}
          </section>

          {view.specifications.length > 0 && (
            <section aria-labelledby="listing-details" className="flex flex-col gap-1">
              <SectionHeader id="listing-details" title="Details" />
              <KeyValueList
                columns={2}
                items={view.specifications.map((spec) => ({ label: spec.label, value: spec.value }))}
              />
            </section>
          )}
        </div>
      </div>

      {isSeller && (
        <div className="mt-10">
          <SellerOffers listingId={view.id} currency={view.currency} />
        </div>
      )}

      {!isSeller && publiclyListed && (
        <ContactSellerDialog
          open={contactOpen}
          onOpenChange={setContactOpen}
          listingId={view.id}
          listingTitle={view.title}
          sellerName={view.seller.name}
          defaults={signedIn ? contactDefaults : undefined}
        />
      )}
      {signedIn && !isSeller && (
        <ReportListingDialog open={reportOpen} onOpenChange={setReportOpen} listingId={view.id} />
      )}
    </>
  )
}

/**
 * Save / Saved, backed by the wishlist toggle. Shows the new state at once and settles on
 * what the API answers (the endpoint toggles, so its answer is the truth).
 */
function SaveButton({ listingId, saved }: { listingId: string; saved: boolean }) {
  const [toggle, { isLoading }] = useToggleListingWishlistMutation()
  const [override, setOverride] = React.useState<boolean | null>(null)
  const current = override ?? saved

  const onClick = async () => {
    const next = !current
    setOverride(next)
    try {
      const result = await toggle(listingId).unwrap()
      setOverride(result.wishlisted)
      toast.success(result.wishlisted ? 'Saved' : 'Removed from saved', {
        description: result.wishlisted ? 'Find it under Saved in the Revvie app.' : undefined,
      })
    } catch (error) {
      setOverride(null)
      toast.error("Couldn't update saved listings", {
        description: describeError(error).message ?? 'Check your connection and try again.',
      })
    }
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      aria-pressed={current}
      disabled={isLoading}
      onClick={onClick}
    >
      <HeartIcon
        aria-hidden
        weight={current ? 'fill' : 'regular'}
        className={current ? 'text-brand-primary' : undefined}
      />
      {current ? 'Saved' : 'Save'}
    </Button>
  )
}
