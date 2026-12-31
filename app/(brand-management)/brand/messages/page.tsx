'use client'

import { Suspense, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowLeftIcon, EnvelopeSimpleIcon } from '@phosphor-icons/react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge, type BadgeTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState, ErrorState, PageHeader, SearchInput, Toolbar } from '@/components/patterns'
import { PageSkeleton } from '@/components/loading/page-skeleton'
import { BrandPage, BrandPageGate, type ActiveBusiness } from '@/components/brand/brand-page'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import {
  useGetBusinessInquiriesQuery,
  useUpdateInquiryStatusMutation,
} from '@/features/business/api'
import type { BusinessInquiry } from '@/features/business/schemas'
import { initials } from '@/shared/lib/initials'
import { formatRelativeTime, useNow } from '@/shared/lib/relative-time'
import { cn } from '@/lib/utils'

type Status = BusinessInquiry['status']

const STATUS: Record<Status, { label: string; tone: BadgeTone }> = {
  OPEN: { label: 'Open', tone: 'brand' },
  IN_PROGRESS: { label: 'In progress', tone: 'info' },
  RESOLVED: { label: 'Resolved', tone: 'live' },
  CLOSED: { label: 'Closed', tone: 'neutral' },
}
const STATUSES = Object.keys(STATUS) as Status[]

const fullDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

/**
 * Customer inquiries riders send to the business (`GET/PATCH /business/:id/inquiries`).
 * There is no in-app reply endpoint: replies go out by email to the rider's address, and
 * the status is tracked here.
 */
export default function BrandMessagesPage() {
  return (
    <BrandPageGate>
      {(active) => (
        <Suspense fallback={<PageSkeleton rows={3} />}>
          <Inbox {...active} />
        </Suspense>
      )}
    </BrandPageGate>
  )
}

function Inbox({ business, businessId }: ActiveBusiness) {
  const now = useNow()
  const linked = useSearchParams().get('inquiry')
  const inquiries = useGetBusinessInquiriesQuery(businessId)
  const [updateStatus, { isLoading: updating }] = useUpdateInquiryStatusMutation()
  const [filter, setFilter] = useState<Status | 'ALL'>('ALL')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(linked)

  const list = useMemo(() => inquiries.data ?? [], [inquiries.data])
  const counts = useMemo(() => {
    const c: Record<Status, number> = { OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0, CLOSED: 0 }
    for (const i of list) c[i.status] += 1
    return c
  }, [list])
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return list.filter(
      (i) =>
        (filter === 'ALL' || i.status === filter) &&
        (!q ||
          i.subject.toLowerCase().includes(q) ||
          i.message.toLowerCase().includes(q) ||
          (i.fromUser?.name ?? '').toLowerCase().includes(q) ||
          (i.fromUser?.email ?? '').toLowerCase().includes(q)),
    )
  }, [list, filter, search])
  const selected = list.find((i) => i.id === selectedId) ?? null

  const changeStatus = async (inquiry: BusinessInquiry, status: Status) => {
    try {
      await updateStatus({ businessId, inquiryId: inquiry.id, data: { status } }).unwrap()
      toastSuccess(`Marked as ${STATUS[status].label.toLowerCase()}`)
    } catch (err) {
      toastFailure('update the inquiry', err)
    }
  }

  return (
    <BrandPage width="wide">
      <PageHeader
        title="Messages"
        description={`Questions riders send to ${business.displayName}. Reply by email and keep the status up to date here.`}
      />

      {inquiries.isError ? (
        <ErrorState
          variant="panel"
          what="load inquiries"
          error={inquiries.error}
          onRetry={inquiries.refetch}
          retrying={inquiries.isFetching}
        />
      ) : !inquiries.isLoading && list.length === 0 ? (
        <EmptyState
          art="speech"
          title="No inquiries yet"
          description="When a rider sends your business a question from the app, it lands here."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(320px,400px)_1fr]">
          <div className={cn('flex min-w-0 flex-col', selected && 'hidden lg:flex')}>
            <Toolbar
              // In this narrow column the search is as wide as the filter and the list under it.
              className="md:flex-col md:items-stretch md:*:max-w-none"
              search={
                <SearchInput
                  value={search}
                  onValueChange={setSearch}
                  placeholder="Search by rider, email or subject"
                />
              }
              filters={
                <Select value={filter} onValueChange={(v) => setFilter(v as Status | 'ALL')}>
                  <SelectTrigger className="w-full" aria-label="Filter by status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All statuses ({list.length})</SelectItem>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATUS[s].label} ({counts[s]})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              }
            />
            <Card padding="none" className="overflow-hidden">
              {inquiries.isLoading ? (
                <div aria-hidden>
                  {Array.from({ length: 5 }, (_, i) => (
                    <div key={i} className="flex flex-col gap-2 border-b border-hairline p-4 last:border-b-0">
                      <Skeleton className="h-4 w-1/2 rounded-[8px]" />
                      <Skeleton className="h-3 w-3/4 rounded-[6px]" />
                    </div>
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <EmptyState
                  bare
                  title="Nothing matches"
                  description="Try another search or status."
                />
              ) : (
                <ul className="divide-y divide-hairline" aria-label="Inquiries">
                  {filtered.map((inq) => {
                    const active = inq.id === selectedId
                    const name = inq.fromUser?.name || 'A rider'
                    return (
                      <li key={inq.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(inq.id)}
                          aria-current={active ? 'true' : undefined}
                          className={cn(
                            'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary',
                            active && 'bg-brand-primary-soft hover:bg-brand-primary-soft',
                          )}
                        >
                          <Avatar className="mt-0.5 size-9">
                            {inq.fromUser?.avatar && <AvatarImage src={inq.fromUser.avatar} alt="" />}
                            <AvatarFallback className="text-xs">{initials(name)}</AvatarFallback>
                          </Avatar>
                          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className="truncate type-title-sm text-text-primary">{name}</span>
                              <span className="shrink-0 type-caption text-text-muted">
                                {formatRelativeTime(inq.createdAt, now)}
                              </span>
                            </span>
                            <span className="truncate type-body-dense text-text-primary">
                              {inq.subject}
                            </span>
                            <span className="flex items-center gap-2">
                              <span className="min-w-0 flex-1 truncate type-caption text-text-secondary">
                                {inq.message}
                              </span>
                              <Badge tone={STATUS[inq.status].tone} size="sm">
                                {STATUS[inq.status].label}
                              </Badge>
                            </span>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>
          </div>

          <div className={cn('min-w-0', !selected && 'hidden lg:block')}>
            {selected ? (
              <Card padding="lg" className="gap-5" aria-labelledby="inquiry-subject">
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-2 self-start text-text-secondary lg:hidden"
                  onClick={() => setSelectedId(null)}
                >
                  <ArrowLeftIcon size={18} aria-hidden />
                  All messages
                </Button>
                <div className="flex flex-col gap-1">
                  <h2 id="inquiry-subject" className="type-headline break-words text-text-primary">
                    {selected.subject}
                  </h2>
                  <p className="type-caption text-text-secondary">
                    From {selected.fromUser?.name || 'a rider'}
                    {selected.fromUser?.email ? ` (${selected.fromUser.email})` : ''} ·{' '}
                    <time dateTime={selected.createdAt}>
                      {fullDate.format(new Date(selected.createdAt))}
                    </time>
                  </p>
                </div>
                <p className="whitespace-pre-wrap break-words type-body text-text-primary">
                  {selected.message}
                </p>
                <div className="flex flex-col gap-3 border-t border-hairline pt-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex flex-col gap-[7px] sm:w-56">
                    <Label htmlFor="inquiry-status">Status</Label>
                    <Select
                      value={selected.status}
                      disabled={updating}
                      onValueChange={(v) => void changeStatus(selected, v as Status)}
                    >
                      <SelectTrigger id="inquiry-status" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {STATUS[s].label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {selected.fromUser?.email ? (
                    <Button asChild>
                      <a
                        href={`mailto:${selected.fromUser.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                      >
                        <EnvelopeSimpleIcon size={18} aria-hidden />
                        Reply by email
                      </a>
                    </Button>
                  ) : (
                    <p className="type-caption text-text-secondary">
                      This rider has no email on their account, so there is no way to reply from
                      the web yet.
                    </p>
                  )}
                </div>
              </Card>
            ) : (
              <EmptyState
                title="Select a message"
                description="Pick an inquiry on the left to read it and reply."
                className="h-full min-h-64"
              />
            )}
          </div>
        </div>
      )}
    </BrandPage>
  )
}
