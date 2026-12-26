'use client'

import * as React from 'react'

import {
  SearchInput,
  SectionHeader,
  TableMessageRow,
  TableSkeletonRows,
} from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatRupees } from '@/features/events/event-draft'
import type { EventOrder, EventTicket, TicketTier } from '@/features/events/schemas'
import { formatShortDate, formatTime } from '@/features/rides/format'

const TICKET_STATUS: Record<EventTicket['status'], { label: string; tone: 'live' | 'neutral' | 'danger' }> = {
  BOOKED: { label: 'Booked', tone: 'neutral' },
  USED: { label: 'Checked in', tone: 'live' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
}

const PAYMENT_LABEL: Record<EventOrder['paymentMethod'], string> = {
  FREE: 'Free',
  CASH: 'Cash',
  UPI: 'UPI',
}

const PAYMENT_STATUS: Record<
  EventOrder['paymentStatus'],
  { label: string; tone: 'live' | 'warning' | 'danger' | 'neutral' }
> = {
  COMPLETED: { label: 'Paid', tone: 'neutral' },
  PENDING_CASH: { label: 'Cash due at gate', tone: 'warning' },
  FAILED: { label: 'Failed', tone: 'danger' },
  REFUNDED: { label: 'Refunded', tone: 'neutral' },
}

export function EventTiersTable({ tiers, loading }: { tiers: TicketTier[]; loading: boolean }) {
  return (
    <section aria-labelledby="event-tiers">
      <SectionHeader id="event-tiers" title="Ticket types" />
      <Card padding="none" className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead numeric>Price</TableHead>
              <TableHead numeric>Booked</TableHead>
              <TableHead numeric>Left</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && tiers.length === 0 ? (
              <TableSkeletonRows rows={2} columns={4} />
            ) : tiers.length === 0 ? (
              <TableMessageRow colSpan={4}>
                <p className="px-4 py-5 type-body-dense text-text-muted">No ticket types.</p>
              </TableMessageRow>
            ) : (
              tiers.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <span className="text-text-primary">{t.name}</span>
                    {t.description && (
                      <span className="block type-caption text-text-secondary">{t.description}</span>
                    )}
                  </TableCell>
                  <TableCell numeric>{formatRupees(t.price)}</TableCell>
                  <TableCell numeric>
                    {typeof t.quantity === 'number' && typeof t.availableQuantity === 'number'
                      ? `${t.quantity - t.availableQuantity} / ${t.quantity}`
                      : '—'}
                  </TableCell>
                  <TableCell numeric>{t.availableQuantity ?? '—'}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </section>
  )
}

/** Latest 30 passes (the metrics endpoint returns at most 30). Filtering is over those 30. */
export function EventTicketsTable({ tickets, loading }: { tickets: EventTicket[]; loading: boolean }) {
  const [filter, setFilter] = React.useState('')
  const q = filter.trim().toLowerCase()
  const rows = q
    ? tickets.filter(
        (t) =>
          t.ticketCode.toLowerCase().includes(q) ||
          (t.user?.name ?? '').toLowerCase().includes(q) ||
          (t.tier?.name ?? '').toLowerCase().includes(q),
      )
    : tickets

  return (
    <section aria-labelledby="event-passes">
      <SectionHeader
        id="event-passes"
        title="Latest passes"
        description="The 30 most recent bookings."
        action={
          <SearchInput
            value={filter}
            onValueChange={setFilter}
            placeholder="Name, code or type"
            aria-label="Filter passes"
            className="w-56 max-w-full"
          />
        }
      />
      <Card padding="none" className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rider</TableHead>
              <TableHead>Ticket code</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Booked</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeletonRows rows={4} columns={5} />
            ) : rows.length === 0 ? (
              <TableMessageRow colSpan={5}>
                <p className="px-4 py-5 type-body-dense text-text-muted">
                  {q ? 'No passes match that filter.' : 'No passes booked yet.'}
                </p>
              </TableMessageRow>
            ) : (
              rows.map((t) => {
                const status = TICKET_STATUS[t.status]
                return (
                  <TableRow key={t.id}>
                    <TableCell className="text-text-primary">{t.user?.name ?? '—'}</TableCell>
                    <TableCell className="font-mono text-[13px]">{t.ticketCode}</TableCell>
                    <TableCell>{t.tier?.name ?? '—'}</TableCell>
                    <TableCell>
                      <Badge tone={status.tone} size="sm">
                        {status.label}
                        {t.status === 'USED' && t.scannedAt ? ` ${formatTime(t.scannedAt)}` : ''}
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatShortDate(t.createdAt)}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </section>
  )
}

export function EventOrdersTable({ orders, loading }: { orders: EventOrder[]; loading: boolean }) {
  return (
    <section aria-labelledby="event-orders">
      <SectionHeader id="event-orders" title="Latest orders" description="The 30 most recent orders." />
      <Card padding="none" className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Buyer</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead numeric>Amount</TableHead>
              <TableHead numeric>You get</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeletonRows rows={3} columns={5} />
            ) : orders.length === 0 ? (
              <TableMessageRow colSpan={5}>
                <p className="px-4 py-5 type-body-dense text-text-muted">No orders yet.</p>
              </TableMessageRow>
            ) : (
              orders.map((o) => {
                const status = PAYMENT_STATUS[o.paymentStatus]
                return (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-[13px]">{o.orderNumber}</TableCell>
                    <TableCell className="text-text-primary">{o.user?.name ?? '—'}</TableCell>
                    <TableCell>
                      <span className="flex flex-wrap items-center gap-2">
                        {PAYMENT_LABEL[o.paymentMethod]}
                        {o.paymentMethod !== 'FREE' && (
                          <Badge tone={status.tone} size="sm">
                            {status.label}
                          </Badge>
                        )}
                      </span>
                    </TableCell>
                    <TableCell numeric>{formatRupees(o.totalAmount)}</TableCell>
                    <TableCell numeric>{formatRupees(o.organiserEarnings)}</TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </section>
  )
}
