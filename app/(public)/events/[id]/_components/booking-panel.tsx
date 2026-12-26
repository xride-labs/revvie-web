'use client'

import * as React from 'react'
import Link from 'next/link'
import { MinusIcon, PlusIcon } from '@phosphor-icons/react'

import { CopyButton, SceneArt, SectionHeader } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { toast } from '@/components/ui/sonner'
import { useBookTicketMutation } from '@/features/events/api'
import { formatRupees } from '@/features/events/event-draft'
import type { EventItem, EventTicket, TicketTier } from '@/features/events/schemas'
import { mutationErrorMessage } from '@/features/rides/errors'
import { cn } from '@/lib/utils'

/** Backend cap per booking (`bookTicketSchema.quantity.max(10)`). */
const MAX_PER_BOOKING = 10

/**
 * Book passes (`POST /events/:id/book`). Free passes are issued straight away. Paid passes
 * are booked as "pay in cash at the gate": Revvie has no online payment for event tickets
 * yet, so the page does not show a UPI ID or QR it cannot stand behind.
 */
export function BookingPanel({
  event,
  isAuthenticated,
}: {
  event: EventItem
  isAuthenticated: boolean
}) {
  const tiers = event.ticketTiers ?? []
  const firstAvailable = tiers.find((t) => t.availableQuantity > 0) ?? tiers[0] ?? null
  const [tierId, setTierId] = React.useState<string | null>(firstAvailable?.id ?? null)
  const [quantity, setQuantity] = React.useState(1)
  const [booked, setBooked] = React.useState<EventTicket[] | null>(null)
  const [book, { isLoading }] = useBookTicketMutation()

  const tier: TicketTier | null = tiers.find((t) => t.id === tierId) ?? null
  const unitPrice = tier ? tier.price : (event.price ?? 0)
  const total = unitPrice * quantity
  const maxQty = Math.max(
    1,
    Math.min(MAX_PER_BOOKING, tier?.maxPerUser ?? MAX_PER_BOOKING, tier?.availableQuantity ?? MAX_PER_BOOKING),
  )
  const soldOut = tier ? tier.availableQuantity <= 0 : false
  const [now] = React.useState(() => Date.now())
  const ended = new Date(event.endedAt ?? event.scheduledAt).getTime() < now
  const cancelled = event.status === 'CANCELLED'
  const myTickets = event.myTickets ?? []

  const submit = async () => {
    try {
      const res = await book({
        eventId: event.id,
        data: {
          ...(tier ? { tierId: tier.id } : {}),
          quantity,
          paymentMethod: total > 0 ? 'CASH' : 'FREE',
        },
      }).unwrap()
      setBooked(res.tickets)
      setQuantity(1)
      toast.success(quantity === 1 ? 'Pass booked' : `${quantity} passes booked`)
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't book. Try again."))
    }
  }

  return (
    <aside aria-label="Booking" className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
      <section aria-labelledby="event-booking">
        <SectionHeader id="event-booking" title="Passes" />
        <Card padding="lg" className="gap-4">
          {booked ? (
            <div className="flex flex-col items-center gap-3 text-center" role="status">
              <SceneArt name="ticket" size={112} />
              <p className="font-display text-lg leading-6 font-bold text-text-primary">
                You&apos;re booked
              </p>
              <p className="type-body-dense text-text-secondary">
                Show the code at the gate. We also emailed it to you.
              </p>
              <ul className="w-full divide-y divide-hairline rounded-sm bg-elevated text-left">
                {booked.map((t) => (
                  <li key={t.id} className="flex items-center gap-1 px-3 py-2 font-mono text-[13px] text-text-primary">
                    <span className="min-w-0 flex-1 truncate">{t.ticketCode}</span>
                    <CopyButton value={t.ticketCode} what="ticket code" />
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild size="sm" variant="secondary">
                  <Link href="/events/my-tickets">My tickets</Link>
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setBooked(null)}>
                  Book more
                </Button>
              </div>
            </div>
          ) : cancelled ? (
            <p className="type-body-dense text-text-secondary">This event was cancelled.</p>
          ) : ended ? (
            <p className="type-body-dense text-text-secondary">This event has ended.</p>
          ) : (
            <>
              {tiers.length > 0 && (
                <fieldset className="flex flex-col gap-2">
                  <legend className="sr-only">Ticket type</legend>
                  {tiers.map((t) => {
                    const out = t.availableQuantity <= 0
                    const checked = t.id === tierId
                    return (
                      <label
                        key={t.id}
                        className={cn(
                          'flex min-h-14 cursor-pointer items-start gap-3 rounded-sm border px-3.5 py-3 transition-colors',
                          'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-primary',
                          checked ? 'border-brand-primary bg-brand-primary-soft' : 'border-border bg-elevated',
                          out && 'cursor-not-allowed opacity-50',
                        )}
                      >
                        <input
                          type="radio"
                          name="event-tier"
                          value={t.id}
                          checked={checked}
                          disabled={out || !isAuthenticated}
                          onChange={() => {
                            setTierId(t.id)
                            setQuantity(1)
                          }}
                          className="mt-1 size-4 accent-[var(--rv-brand-primary)]"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-3">
                            <span className="type-body-dense font-medium text-text-primary">{t.name}</span>
                            <span className="type-metric-sm text-text-primary">{formatRupees(t.price)}</span>
                          </span>
                          {t.description && (
                            <span className="block type-caption text-text-secondary">{t.description}</span>
                          )}
                          <span className="block type-caption tabular-nums text-text-muted">
                            {out ? 'Sold out' : `${t.availableQuantity} left`}
                          </span>
                        </span>
                      </label>
                    )
                  })}
                </fieldset>
              )}

              {!isAuthenticated ? (
                <Button asChild fullWidth>
                  <Link href={`/login?next=/events/${event.id}`}>Sign in to book</Link>
                </Button>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <span id="event-qty-label" className="type-label text-text-muted">
                      Passes
                    </span>
                    <div className="flex items-center gap-1" role="group" aria-labelledby="event-qty-label">
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon-sm"
                        aria-label="One fewer pass"
                        disabled={quantity <= 1}
                        onClick={() => setQuantity((n) => Math.max(1, n - 1))}
                      >
                        <MinusIcon />
                      </Button>
                      <output aria-live="polite" className="w-8 text-center type-metric text-text-primary">
                        {quantity}
                      </output>
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon-sm"
                        aria-label="One more pass"
                        disabled={quantity >= maxQty}
                        onClick={() => setQuantity((n) => Math.min(maxQty, n + 1))}
                      >
                        <PlusIcon />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-hairline pt-3">
                    <span className="type-body-dense text-text-secondary">Total</span>
                    <span className="type-metric text-text-primary">{formatRupees(total)}</span>
                  </div>
                  {total > 0 && (
                    <p className="type-caption text-text-muted">
                      Pay the host in cash at the gate. Revvie does not take online payment for
                      event passes yet.
                    </p>
                  )}
                  <Button fullWidth onClick={submit} loading={isLoading} disabled={soldOut}>
                    {total > 0
                      ? `Book ${quantity === 1 ? 'pass' : `${quantity} passes`}`
                      : `Get ${quantity === 1 ? 'a free pass' : `${quantity} free passes`}`}
                  </Button>
                </>
              )}
            </>
          )}
        </Card>
      </section>

      {myTickets.length > 0 && !booked && (
        <section aria-labelledby="event-my-passes">
          <SectionHeader
            id="event-my-passes"
            title="Your passes"
            action={
              <Link
                href="/events/my-tickets"
                className="inline-flex min-h-11 items-center font-display text-sm font-semibold text-brand-primary-text underline-offset-4 hover:underline"
              >
                All tickets
              </Link>
            }
          />
          <Card padding="none" className="overflow-hidden">
            <ul className="divide-y divide-hairline">
              {myTickets.map((t) => (
                <li key={t.id} className="flex items-center gap-2 px-4 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block type-caption text-text-secondary">
                      {t.tier?.name ?? 'Pass'} · {t.status === 'USED' ? 'Checked in' : t.status === 'CANCELLED' ? 'Cancelled' : 'Ready'}
                    </span>
                    <span className="block truncate font-mono text-[13px] text-text-primary">{t.ticketCode}</span>
                  </span>
                  <CopyButton value={t.ticketCode} what="ticket code" />
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </aside>
  )
}
