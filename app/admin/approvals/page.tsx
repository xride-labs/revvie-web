'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ArrowsClockwiseIcon, FileTextIcon } from '@phosphor-icons/react'

import { audienceSummary } from '@/components/brand/campaign-audience'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { CountPill } from '@/components/ui/badge'
import { toast } from '@/components/ui/sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConfirmDialog, PageHeader, describeError } from '@/components/patterns'
import type { AdminAdCampaign, PendingBusiness } from '@/entities/admin/model'
import {
  useAcceptRideParticipantMutation,
  useApproveAdCampaignMutation,
  useApproveBusinessSubmissionMutation,
  useApproveClubRequestMutation,
  useDeclineRideParticipantMutation,
  useGetAdCampaignsQuery,
  useGetApprovalsQuery,
  useGetBusinessSubmissionsQuery,
  useRejectAdCampaignMutation,
  useRejectBusinessSubmissionMutation,
  useRejectClubRequestMutation,
} from '@/features/admin/api'
import {
  useModerationBulkActionMutation,
  useSetClubVerifiedMutation,
} from '@/features/admin/api/moderation'
import type { BulkActionRequest } from '@/features/admin/schemas'
import { initials } from '@/shared/lib/initials'

import { NotesDialog } from '../_components/notes-dialog'
import { formatDate, formatPaise, humanize, plural } from '../_lib/moderation'
import { BusinessDetailSheet } from '../brands/_components/business-detail-sheet'
import { Queue, QueueItem } from './_components/queue'
import { useConsumerHref } from '@/components/admin/admin-viewer'

/** `GET /admin/approvals` returns at most this many per group (backend `take: 100`). */
const APPROVALS_CAP = 100
const AD_LIMIT = 100

const TABS = [
  'businesses',
  'campaigns',
  'clubs',
  'club-requests',
  'ride-requests',
] as const
type Tab = (typeof TABS)[number]

type Bulk = {
  request: BulkActionRequest
  title: string
  description: string
  confirmLabel: string
  done: string
} | null
type Rejecting =
  | { kind: 'business'; item: PendingBusiness }
  | { kind: 'campaign'; item: AdminAdCampaign }
  | null

const cappedCount = (n: number) => (n >= APPROVALS_CAP ? `${APPROVALS_CAP}+` : n)

function TabLabel({
  label,
  count,
}: {
  label: string
  count: number | string | undefined
}) {
  return (
    <span className="inline-flex items-center gap-2">
      {label}
      {typeof count === 'number' && count > 0 ? <CountPill count={count} /> : null}
      {typeof count === 'string' ? (
        <span className="type-caption tabular-nums text-text-muted">{count}</span>
      ) : null}
    </span>
  )
}

export default function AdminApprovalsPage() {
  const toConsumer = useConsumerHref()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const raw = params.get('tab')
  const tab: Tab = (TABS as readonly string[]).includes(raw ?? '')
    ? (raw as Tab)
    : 'businesses'

  const approvals = useGetApprovalsQuery()
  const businesses = useGetBusinessSubmissionsQuery()
  const ads = useGetAdCampaignsQuery({ status: 'PENDING_APPROVAL', limit: AD_LIMIT })

  const [approveBusiness] = useApproveBusinessSubmissionMutation()
  const [rejectBusiness, { isLoading: rejectingBusiness }] =
    useRejectBusinessSubmissionMutation()
  const [approveAd] = useApproveAdCampaignMutation()
  const [rejectAd, { isLoading: rejectingAd }] = useRejectAdCampaignMutation()
  const [setClubVerified] = useSetClubVerifiedMutation()
  const [approveClubRequest] = useApproveClubRequestMutation()
  const [rejectClubRequest] = useRejectClubRequestMutation()
  const [acceptRider] = useAcceptRideParticipantMutation()
  const [declineRider] = useDeclineRideParticipantMutation()
  const [bulkAction, { isLoading: bulkBusy }] = useModerationBulkActionMutation()

  const [busyId, setBusyId] = useState<string | null>(null)
  const [bulk, setBulk] = useState<Bulk>(null)
  const [rejecting, setRejecting] = useState<Rejecting>(null)
  const [detail, setDetail] = useState<PendingBusiness | null>(null)

  const pendingClubs = approvals.data?.pendingClubs ?? []
  const clubRequests = approvals.data?.pendingClubRequests ?? []
  const rideRequests = approvals.data?.pendingRideRequests ?? []
  const bizItems = businesses.data?.items ?? []
  const adItems = ads.data?.items ?? []
  const bizTotal = businesses.data?.pagination.total
  const adTotal = ads.data?.pagination.total

  const setTab = (next: string) => {
    const q = new URLSearchParams(params.toString())
    if (next === 'businesses') q.delete('tab')
    else q.set('tab', next)
    const qs = q.toString()
    // Only the address changes: router.replace would wait for a server round trip first.
    window.history.replaceState(null, '', qs ? `${pathname}?${qs}` : pathname)
  }

  const act = async (
    id: string,
    fn: () => Promise<unknown>,
    done: string,
    failed: string,
  ) => {
    setBusyId(id)
    try {
      await fn()
      toast.success(done)
    } catch (err) {
      toast.error(failed, { description: describeError(err).message })
    } finally {
      setBusyId(null)
    }
  }

  const runBulk = async () => {
    if (!bulk) return
    try {
      const result = await bulkAction(bulk.request).unwrap()
      toast.success(`${bulk.done}: ${result.processed.toLocaleString('en-IN')}`, {
        description:
          result.failed > 0
            ? `${plural(result.failed, 'item')} failed.`
            : result.processed < bulk.request.ids.length
              ? 'The rest were already handled by someone else.'
              : undefined,
      })
      setBulk(null)
    } catch (err) {
      toast.error('Couldn’t finish the bulk action', {
        description: describeError(err).message,
      })
    }
  }

  const doReject = async (note: string) => {
    if (!rejecting) return
    try {
      if (rejecting.kind === 'business') {
        await rejectBusiness({
          businessId: rejecting.item.id,
          notes: note || undefined,
        }).unwrap()
        toast.success(`Rejected ${rejecting.item.displayName}`)
        if (detail?.id === rejecting.item.id) setDetail(null)
      } else {
        await rejectAd({ id: rejecting.item.id, notes: note || undefined }).unwrap()
        toast.success(`Rejected ${rejecting.item.title}`)
      }
      setRejecting(null)
    } catch (err) {
      toast.error('Couldn’t reject it', { description: describeError(err).message })
    }
  }

  const refetchAll = () => {
    void approvals.refetch()
    void businesses.refetch()
    void ads.refetch()
  }
  const refreshing = approvals.isFetching || businesses.isFetching || ads.isFetching
  const approvalsCap = (n: number) =>
    n >= APPROVALS_CAP
      ? 'Only the newest 100 are listed. Handle these to see the rest.'
      : undefined

  return (
    <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-5">
      <PageHeader
        title="Approvals"
        description="Everything waiting for an admin decision. Approving makes it live; rejected businesses and campaigns keep your note."
        actions={
          <Button
            variant="secondary"
            onClick={refetchAll}
            loading={refreshing}
            loadingText="Refreshing"
          >
            <ArrowsClockwiseIcon size={18} aria-hidden />
            Refresh
          </Button>
        }
      >
        <div className="-mx-1 overflow-x-auto px-1">
          <TabsList variant="line" aria-label="Approval queues">
            <TabsTrigger value="businesses">
              <TabLabel label="Businesses" count={bizTotal} />
            </TabsTrigger>
            <TabsTrigger value="campaigns">
              <TabLabel label="Ad campaigns" count={adTotal} />
            </TabsTrigger>
            <TabsTrigger value="clubs">
              <TabLabel
                label="Club verification"
                count={approvals.data ? cappedCount(pendingClubs.length) : undefined}
              />
            </TabsTrigger>
            <TabsTrigger value="club-requests">
              <TabLabel
                label="Club join requests"
                count={approvals.data ? cappedCount(clubRequests.length) : undefined}
              />
            </TabsTrigger>
            <TabsTrigger value="ride-requests">
              <TabLabel
                label="Ride join requests"
                count={approvals.data ? cappedCount(rideRequests.length) : undefined}
              />
            </TabsTrigger>
          </TabsList>
        </div>
      </PageHeader>

      <TabsContent value="businesses">
        <Queue
          label="Business submissions"
          what="load business submissions"
          loading={businesses.isLoading}
          fetching={businesses.isFetching}
          error={businesses.isError ? businesses.error : undefined}
          onRetry={() => void businesses.refetch()}
          count={bizItems.length}
          total={bizTotal}
          emptyTitle="No businesses waiting"
          emptyDescription="Businesses appear here when an owner submits their profile for verification."
          bulkLabel={`Approve all ${bizItems.length}`}
          bulkDisabled={bulkBusy}
          onBulk={() =>
            setBulk({
              request: {
                module: 'businesses',
                action: 'approve',
                ids: bizItems.map((b) => b.id),
              },
              title: `Approve ${plural(bizItems.length, 'business', 'businesses')}?`,
              description:
                'Each one becomes visible in discovery. Check their documents first.',
              confirmLabel: 'Approve all',
              done: 'Businesses approved',
            })
          }
        >
          {bizItems.map((b) => (
            <QueueItem
              key={b.id}
              leading={
                <Avatar className="size-10 rounded-sm">
                  {b.logoUrl && (
                    <AvatarImage src={b.logoUrl} alt="" className="object-cover" />
                  )}
                  <AvatarFallback className="rounded-sm text-xs">
                    {initials(b.displayName)}
                  </AvatarFallback>
                </Avatar>
              }
              title={b.displayName}
              meta={[
                b.categories?.map(humanize).join(', '),
                b.owner?.name || b.owner?.email,
                [b.city, b.country].filter(Boolean).join(', '),
                `Submitted ${formatDate(b.createdAt) ?? '—'}`,
              ]
                .filter(Boolean)
                .join(' · ')}
              actions={
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-text-primary"
                    onClick={() => setDetail(b)}
                  >
                    Details
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === b.id}
                    onClick={() => setRejecting({ kind: 'business', item: b })}
                  >
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={busyId === b.id}
                    onClick={() =>
                      void act(
                        b.id,
                        () => approveBusiness(b.id).unwrap(),
                        `Approved ${b.displayName}`,
                        'Couldn’t approve the business',
                      )
                    }
                  >
                    Approve
                  </Button>
                </>
              }
            >
              {b.documents && b.documents.length > 0 ? (
                <span className="flex flex-wrap gap-x-4 pt-1">
                  {b.documents.map((doc, i) => (
                    <a
                      key={`${doc.type}-${i}`}
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 type-body-dense text-brand-primary-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand-primary"
                    >
                      <FileTextIcon size={16} aria-hidden />
                      {humanize(doc.type)}
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  ))}
                </span>
              ) : (
                <span className="type-caption text-text-muted">
                  No documents uploaded
                </span>
              )}
            </QueueItem>
          ))}
        </Queue>
      </TabsContent>

      <TabsContent value="campaigns">
        <Queue
          label="Ad campaigns awaiting review"
          what="load ad campaigns"
          loading={ads.isLoading}
          fetching={ads.isFetching}
          error={ads.isError ? ads.error : undefined}
          onRetry={() => void ads.refetch()}
          count={adItems.length}
          total={adTotal}
          emptyTitle="No campaigns waiting"
          emptyDescription="Campaigns businesses send for review show up here. Running campaigns are under Brands."
          bulkLabel={`Approve all ${adItems.length}`}
          bulkDisabled={bulkBusy}
          onBulk={() =>
            setBulk({
              request: {
                module: 'ad-campaigns',
                action: 'approve',
                ids: adItems.map((a) => a.id),
              },
              title: `Approve ${plural(adItems.length, 'campaign')}?`,
              description: 'Each one starts serving in its slots during its run window.',
              confirmLabel: 'Approve all',
              done: 'Campaigns approved',
            })
          }
        >
          {adItems.map((ad) => (
            <QueueItem
              key={ad.id}
              leading={
                ad.imageUrl ? (
                  // Business-supplied creative (user content).
                  <img
                    src={ad.imageUrl}
                    alt=""
                    className="size-14 shrink-0 rounded-sm border border-border bg-elevated object-cover"
                  />
                ) : undefined
              }
              title={ad.title}
              meta={[
                ad.business?.displayName,
                `Button “${ad.ctaLabel}”`,
                `${formatPaise(ad.budgetPaise) ?? '—'} budget`,
                `${formatDate(ad.startsAt) ?? '—'} to ${formatDate(ad.endsAt) ?? '—'}`,
                audienceSummary(ad),
              ]
                .filter(Boolean)
                .join(' · ')}
              actions={
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === ad.id}
                    onClick={() => setRejecting({ kind: 'campaign', item: ad })}
                  >
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={busyId === ad.id}
                    onClick={() =>
                      void act(
                        ad.id,
                        () => approveAd({ id: ad.id }).unwrap(),
                        `Approved ${ad.title}`,
                        'Couldn’t approve the campaign',
                      )
                    }
                  >
                    Approve
                  </Button>
                </>
              }
            >
              {ad.ctaUrl && (
                <a
                  href={ad.ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex min-h-11 max-w-full items-center truncate type-body-dense text-brand-primary-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand-primary"
                >
                  {ad.ctaUrl}
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
            </QueueItem>
          ))}
        </Queue>
      </TabsContent>

      <TabsContent value="clubs">
        <Queue
          label="Clubs awaiting verification"
          what="load clubs awaiting verification"
          loading={approvals.isLoading}
          fetching={approvals.isFetching}
          error={approvals.isError ? approvals.error : undefined}
          onRetry={() => void approvals.refetch()}
          count={pendingClubs.length}
          capNote={approvalsCap(pendingClubs.length)}
          emptyTitle="Every club is verified"
          emptyDescription="New clubs show up here until an admin verifies them."
          bulkLabel={`Verify all ${pendingClubs.length}`}
          bulkDisabled={bulkBusy}
          onBulk={() =>
            setBulk({
              request: {
                module: 'clubs',
                action: 'verify',
                ids: pendingClubs.map((c) => c.id),
              },
              title: `Verify ${plural(pendingClubs.length, 'club')}?`,
              description:
                'Each club gets the verified badge. You can remove it later from Clubs.',
              confirmLabel: 'Verify all',
              done: 'Clubs verified',
            })
          }
        >
          {pendingClubs.map((club) => (
            <QueueItem
              key={club.id}
              title={club.name}
              meta={[
                club.owner?.name ? `Owner ${club.owner.name}` : null,
                plural(club._count?.members ?? 0, 'member'),
                `Created ${formatDate(club.createdAt) ?? '—'}`,
              ]
                .filter(Boolean)
                .join(' · ')}
              actions={
                <>
                  <Button size="sm" variant="ghost" className="text-text-primary" asChild>
                    <Link href={toConsumer(`/clubs/${club.id}`)}>Open club</Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={busyId === club.id}
                    onClick={() =>
                      void act(
                        club.id,
                        () => setClubVerified({ id: club.id, verified: true }).unwrap(),
                        `Verified ${club.name}`,
                        'Couldn’t verify the club',
                      )
                    }
                  >
                    Verify
                  </Button>
                </>
              }
            >
              {club.description && (
                <span className="line-clamp-2 type-body-dense text-text-secondary">
                  {club.description}
                </span>
              )}
            </QueueItem>
          ))}
        </Queue>
      </TabsContent>

      <TabsContent value="club-requests">
        <Queue
          label="Club join requests"
          what="load club join requests"
          loading={approvals.isLoading}
          fetching={approvals.isFetching}
          error={approvals.isError ? approvals.error : undefined}
          onRetry={() => void approvals.refetch()}
          count={clubRequests.length}
          capNote={approvalsCap(clubRequests.length)}
          emptyTitle="No join requests waiting"
          emptyDescription="Requests to join private clubs appear here and in each club’s console."
          bulkLabel={`Approve all ${clubRequests.length}`}
          bulkDisabled={bulkBusy}
          onBulk={() =>
            setBulk({
              request: {
                module: 'club-join-requests',
                action: 'approve',
                ids: clubRequests.map((r) => r.id),
              },
              title: `Approve ${plural(clubRequests.length, 'join request')}?`,
              description: 'Each rider becomes a member of the club they asked to join.',
              confirmLabel: 'Approve all',
              done: 'Join requests approved',
            })
          }
        >
          {clubRequests.map((r) => (
            <QueueItem
              key={r.id}
              leading={
                <Avatar className="size-10">
                  {r.user.avatar && <AvatarImage src={r.user.avatar} alt="" />}
                  <AvatarFallback className="text-xs">
                    {initials(r.user.name || r.user.email)}
                  </AvatarFallback>
                </Avatar>
              }
              title={
                <>
                  {r.user.name || r.user.email || 'A rider'}{' '}
                  <span className="text-text-secondary">wants to join</span> {r.club.name}
                </>
              }
              // A rider with no name is titled by their email; do not repeat it below.
              meta={[r.user.name && r.user.email, `Asked ${formatDate(r.createdAt) ?? '—'}`]
                .filter(Boolean)
                .join(' · ')}
              actions={
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === r.id}
                    onClick={() =>
                      void act(
                        r.id,
                        () => rejectClubRequest(r.id).unwrap(),
                        'Request rejected',
                        'Couldn’t reject the request',
                      )
                    }
                  >
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={busyId === r.id}
                    onClick={() =>
                      void act(
                        r.id,
                        () => approveClubRequest(r.id).unwrap(),
                        'Request approved',
                        'Couldn’t approve the request',
                      )
                    }
                  >
                    Approve
                  </Button>
                </>
              }
            />
          ))}
        </Queue>
      </TabsContent>

      <TabsContent value="ride-requests">
        <Queue
          label="Ride join requests"
          what="load ride join requests"
          loading={approvals.isLoading}
          fetching={approvals.isFetching}
          error={approvals.isError ? approvals.error : undefined}
          onRetry={() => void approvals.refetch()}
          count={rideRequests.length}
          capNote={approvalsCap(rideRequests.length)}
          emptyTitle="No ride requests waiting"
          emptyDescription="Requests to join rides that need approval appear here."
          bulkLabel={`Accept all ${rideRequests.length}`}
          bulkDisabled={bulkBusy}
          onBulk={() =>
            setBulk({
              request: {
                module: 'ride-participants',
                action: 'accept',
                ids: rideRequests.map((r) => r.id),
              },
              title: `Accept ${plural(rideRequests.length, 'rider')}?`,
              description: 'Each rider joins the ride they asked to join.',
              confirmLabel: 'Accept all',
              done: 'Riders accepted',
            })
          }
        >
          {rideRequests.map((r) => (
            <QueueItem
              key={r.id}
              leading={
                <Avatar className="size-10">
                  {r.user.avatar && <AvatarImage src={r.user.avatar} alt="" />}
                  <AvatarFallback className="text-xs">
                    {initials(r.user.name || r.user.email)}
                  </AvatarFallback>
                </Avatar>
              }
              title={
                <>
                  {r.user.name || r.user.email || 'A rider'}{' '}
                  <span className="text-text-secondary">wants to join</span>{' '}
                  {r.ride.title}
                </>
              }
              meta={[
                humanize(r.ride.status),
                r.user.name && r.user.email,
                `Asked ${formatDate(r.joinedAt) ?? '—'}`,
              ]
                .filter(Boolean)
                .join(' · ')}
              actions={
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === r.id}
                    onClick={() =>
                      void act(
                        r.id,
                        () => declineRider(r.id).unwrap(),
                        'Request declined',
                        'Couldn’t decline the request',
                      )
                    }
                  >
                    Decline
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={busyId === r.id}
                    onClick={() =>
                      void act(
                        r.id,
                        () => acceptRider(r.id).unwrap(),
                        'Rider accepted',
                        'Couldn’t accept the rider',
                      )
                    }
                  >
                    Accept
                  </Button>
                </>
              }
            />
          ))}
        </Queue>
      </TabsContent>

      <BusinessDetailSheet
        business={detail}
        onOpenChange={(o) => !o && setDetail(null)}
        onEdit={(id) =>
          router.push(`/admin/brands?q=${encodeURIComponent(detail?.displayName ?? id)}`)
        }
        onApprove={(b) =>
          void act(
            b.id,
            async () => {
              await approveBusiness(b.id).unwrap()
              setDetail(null)
            },
            `Approved ${b.displayName}`,
            'Couldn’t approve the business',
          )
        }
        onReject={(b) => setRejecting({ kind: 'business', item: b })}
        busy={!!detail && busyId === detail.id}
      />

      {rejecting && (
        <NotesDialog
          key={`${rejecting.kind}-${rejecting.item.id}`}
          open
          onOpenChange={(o) => !o && setRejecting(null)}
          title={`Reject ${rejecting.kind === 'business' ? rejecting.item.displayName : rejecting.item.title}?`}
          description={
            rejecting.kind === 'business'
              ? 'The business stays out of discovery. The owner sees your note in their brand settings.'
              : 'The campaign won’t be served. Your note is saved on the campaign.'
          }
          noteLabel="Reason"
          maxLength={rejecting.kind === 'business' ? 1000 : 2000}
          confirmLabel={
            rejecting.kind === 'business' ? 'Reject business' : 'Reject campaign'
          }
          destructive
          loading={rejectingBusiness || rejectingAd}
          onConfirm={(note) => void doReject(note)}
        />
      )}

      <ConfirmDialog
        open={!!bulk}
        onOpenChange={(o) => !o && setBulk(null)}
        loading={bulkBusy}
        title={bulk?.title ?? ''}
        description={bulk?.description}
        confirmLabel={bulk?.confirmLabel ?? 'Confirm'}
        onConfirm={runBulk}
      />
    </Tabs>
  )
}
