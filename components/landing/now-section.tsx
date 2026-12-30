import Link from 'next/link'
import { ArrowRightIcon, ImageIcon } from '@phosphor-icons/react/dist/ssr'

import {
  formatEventWhen,
  formatListingPrice,
  humanizeEnum,
  isoOrUndefined,
} from '@/features/landing/format'
import type { PublicEventSummary, PublicListingSummary } from '@/features/landing/schemas'
import type { TeaserResult } from '@/features/landing/server'

/**
 * "On Revvie now": real public data, read on the server from `/api/public/events` and
 * `/api/public/marketplace` (cached five minutes). Nothing is sample data. A column with no
 * items, or whose request failed, is left out; when both are empty the whole section is
 * omitted rather than showing a hollow teaser on the landing page. The full, stateful pages
 * (/events, /marketplace) carry the loading / empty / error UI.
 */
export function NowSection({
  events,
  listings,
}: {
  events: TeaserResult<PublicEventSummary>
  listings: TeaserResult<PublicListingSummary>
}) {
  const hasEvents = events.ok && events.items.length > 0
  const hasListings = listings.ok && listings.items.length > 0
  if (!hasEvents && !hasListings) return null

  return (
    <section
      id="now"
      aria-labelledby="now-title"
      className="landing-section border-b border-border"
    >
      <div className="landing-container flex flex-col gap-12">
        <header className="flex max-w-[44rem] flex-col gap-4">
          <p className="type-eyebrow">Open to everyone</p>
          <h2 id="now-title" className="type-hero-section text-balance text-text-primary">
            On Revvie right now.
          </h2>
          <p className="type-lead text-text-secondary">
            Public events and marketplace listings from riders and clubs on the beta. You
            can browse both without an account.
          </p>
        </header>

        <div
          className={
            hasEvents && hasListings
              ? 'grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16'
              : 'grid gap-12'
          }
        >
          {hasEvents && <EventsColumn events={events.items} />}
          {hasListings && <ListingsColumn listings={listings.items} />}
        </div>
      </div>
    </section>
  )
}

function ColumnHeader({
  title,
  href,
  linkLabel,
}: {
  title: string
  href: string
  linkLabel: string
}) {
  return (
    <div className="flex items-end justify-between gap-4 pb-3">
      <h3 className="type-section text-text-primary">{title}</h3>
      <Link
        href={href}
        className="inline-flex min-h-11 items-center gap-1.5 font-display text-sm font-semibold text-brand-primary-text underline-offset-4 hover:underline"
      >
        {linkLabel}
        <ArrowRightIcon size={16} aria-hidden />
      </Link>
    </div>
  )
}

function EventsColumn({ events }: { events: PublicEventSummary[] }) {
  return (
    <div className="flex flex-col">
      <ColumnHeader
        title="Upcoming public events"
        href="/events"
        linkLabel="All events"
      />
      <ul className="flex flex-col border-t border-border">
        {events.map((event) => {
          const when = formatEventWhen(event.scheduledAt)
          const meta = [humanizeEnum(event.category), event.location, event.club?.name]
            .filter(Boolean)
            .join(' · ')
          return (
            <li key={event.id} className="border-b border-hairline">
              <Link
                href={`/events/${event.id}`}
                className="group flex flex-col gap-1 py-4 transition-colors duration-150 hover:bg-surface focus-visible:bg-surface md:px-2"
              >
                {when && (
                  <time
                    dateTime={isoOrUndefined(event.scheduledAt)}
                    className="type-label text-brand-primary-text tabular-nums"
                  >
                    {when}
                  </time>
                )}
                <span className="type-title text-text-primary group-hover:underline group-hover:underline-offset-4">
                  {event.title}
                </span>
                {meta && (
                  <span className="type-body-dense text-text-secondary">{meta}</span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ListingsColumn({ listings }: { listings: PublicListingSummary[] }) {
  return (
    <div className="flex flex-col">
      <ColumnHeader
        title="Latest in the marketplace"
        href="/marketplace"
        linkLabel="Open the marketplace"
      />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 border-t border-border pt-5 md:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
        {listings.map((listing) => {
          const image = listing.images[0]
          const meta = [listing.featured && 'Sponsored', listing.condition]
            .filter(Boolean)
            .join(' · ')
          return (
            <li key={listing.id}>
              <Link
                href={`/marketplace/${listing.id}`}
                className="group flex flex-col gap-2 rounded-lg"
              >
                <div className="relative aspect-square overflow-hidden rounded-lg border border-border bg-elevated">
                  {image ? (
                    <img
                      src={image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center">
                      <ImageIcon size={24} aria-hidden className="text-text-muted" />
                      <span className="sr-only">No photo</span>
                    </div>
                  )}
                </div>
                <span className="line-clamp-2 type-title-sm text-text-primary group-hover:underline group-hover:underline-offset-4">
                  {listing.title}
                </span>
                <span className="type-metric-sm text-text-primary">
                  {formatListingPrice(listing.price, listing.currency)}
                </span>
                {/* The place gets its own line so the city is not cut off. */}
                {listing.locationLabel && (
                  <span className="line-clamp-1 type-caption text-text-secondary">
                    {listing.locationLabel}
                  </span>
                )}
                {meta && <span className="type-caption text-text-muted">{meta}</span>}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
