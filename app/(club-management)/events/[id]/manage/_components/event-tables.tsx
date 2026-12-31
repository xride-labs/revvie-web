'use client'

import * as React from 'react'

import {
  ConfirmDialog,
  SearchInput,
  SectionHeader,
  TableMessageRow,
  TableSkeletonRows,
} from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { toast } from '@/components/ui/sonner'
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
import { mutationErrorMessage } from '@/features/rides/errors'
import { formatShortDate, formatTime } from '@/features/rides/format'

import { rupees } from '../_lib/money'
import { useCollectOrderCashMutation } from '../_lib/money-api'

const TICKET_STATUS: Record<EventTicket['status'], { label: string; tone: 'live' | 'neutral' | 'danger' }> = {
  BOOKED: { label: 'Booked', tone: 'neutral' },
  USED: { label: 'Checked in', tone: 'live' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
}

/** On phones only who, the state and the money fit; the rest moves under the name. */
const WIDE_ONLY = 'hidden sm:table-cell'
const PASS_COLUMNS = [undefined, WIDE_ONLY, WIDE_ONLY, undefined, WIDE_ONLY]
const ORDER_COLUMNS = [WIDE_ONLY, undefined, undefined, undefined]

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
                  {/* A description is a sentence or two: it wraps, or it pushes the numbers off. */}
                  <TableCell primary className="whitespace-normal">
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
              <TableHead className={WIDE_ONLY}>Ticket code</TableHead>
              <TableHead className={WIDE_ONLY}>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className={WIDE_ONLY}>Booked</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeletonRows rows={4} columns={5} columnClassNames={PASS_COLUMNS} />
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
                    <TableCell primary className="text-text-primary">
                      <span className="block truncate">{t.user?.name ?? '—'}</span>
                      <span className="block truncate font-mono text-[13px] text-text-secondary sm:hidden">
                        {t.ticketCode}
                      </span>
                      <span className="block truncate type-caption text-text-secondary sm:hidden">
                        {t.tier?.name}
                      </span>
                    </TableCell>
                    <TableCell className={`font-mono text-[13px] ${WIDE_ONLY}`}>{t.ticketCode}</TableCell>
                    <TableCell className={WIDE_ONLY}>{t.tier?.name ?? '—'}</TableCell>
                    <TableCell>
                      <Badge tone={status.tone} size="sm">
                        {status.label}
                        {t.status === 'USED' && t.scannedAt ? ` ${formatTime(t.scannedAt)}` : ''}
                      </Badge>
                    </TableCell>
                    <TableCell className={`tabular-nums ${WIDE_ONLY}`}>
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

/** What has happened to the money for one order. Only unpaid cash can be acted on. */
function Payment({
  order,
  cancelled,
  onCollect,
}: {
  order: EventOrder
  cancelled: boolean
  onCollect: () => void
}) {
  if (order.paymentMethod === 'FREE') {
    // A price with no method: older servers marked these paid without anyone taking money.
    if (order.totalAmount > 0) return <Badge size="sm">Not recorded</Badge>
    return <span className="text-text-muted">—</span>
  }
  if (order.paymentStatus === 'PENDING_CASH') {
    if (cancelled) return <Badge size="sm">Not collected</Badge>
    return (
      <span className="flex flex-wrap items-center gap-2 max-sm:flex-col max-sm:items-start">
        <Badge tone="warning" size="sm">
          Cash due
        </Badge>
        <Button size="sm" variant="secondary" onClick={onCollect}>
          Mark collected
        </Button>
      </span>
    )
  }
  if (order.paymentStatus === 'FAILED') {
    return (
      <Badge tone="danger" size="sm">
        Failed
      </Badge>
    )
  }
  const settled =
    order.paymentStatus === 'REFUNDED'
      ? 'Refunded'
      : order.paymentMethod === 'UPI'
        ? // Only ever a reference the buyer typed. Nothing checked that the money arrived.
          'UPI, not verified'
        : 'Collected'
  return <Badge size="sm">{settled}</Badge>
}

export function EventOrdersTable({
  eventId,
  cancelled,
  orders,
  loading,
}: {
  eventId: string
  cancelled: boolean
  orders: EventOrder[]
  loading: boolean
}) {
  const [collecting, setCollecting] = React.useState<EventOrder | null>(null)
  const [collect, { isLoading: saving }] = useCollectOrderCashMutation()
  const buyer = collecting?.user?.name ?? 'the buyer'

  const confirm = async () => {
    if (!collecting) return
    try {
      await collect({ eventId, orderId: collecting.id }).unwrap()
      toast.success(`${rupees(collecting.totalAmount)} marked collected`)
      setCollecting(null)
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't record the payment. Try again."))
    }
  }

  return (
    <section aria-labelledby="event-orders">
      <SectionHeader id="event-orders" title="Latest orders" description="The 30 most recent orders." />
      <Card padding="none" className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className={WIDE_ONLY}>Order</TableHead>
              <TableHead>Buyer</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead numeric>Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeletonRows rows={3} columns={4} columnClassNames={ORDER_COLUMNS} />
            ) : orders.length === 0 ? (
              <TableMessageRow colSpan={4}>
                <p className="px-4 py-5 type-body-dense text-text-muted">No orders yet.</p>
              </TableMessageRow>
            ) : (
              orders.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className={`font-mono text-[13px] ${WIDE_ONLY}`}>{o.orderNumber}</TableCell>
                  <TableCell primary className="text-text-primary">
                    <span className="block truncate">{o.user?.name ?? '—'}</span>
                    <span className="block truncate font-mono text-[13px] text-text-secondary sm:hidden">
                      {o.orderNumber}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Payment order={o} cancelled={cancelled} onCollect={() => setCollecting(o)} />
                  </TableCell>
                  <TableCell numeric>{formatRupees(o.totalAmount)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
      <ConfirmDialog
        open={!!collecting}
        onOpenChange={(open) => !open && setCollecting(null)}
        title="Mark cash collected?"
        description={
          collecting
            ? `${rupees(collecting.totalAmount)} from ${buyer}, order ${collecting.orderNumber}. This can't be undone.`
            : undefined
        }
        confirmLabel="Mark collected"
        loading={saving}
        onConfirm={confirm}
      />
    </section>
  )
}
