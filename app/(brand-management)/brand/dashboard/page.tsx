'use client'

import Link from 'next/link'
import {
  ArrowRightIcon,
  CheckCircleIcon,
  CircleIcon,
  PlusIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  EmptyState,
  ErrorState,
  PageHeader,
  SectionHeader,
  StatStrip,
  type StatCardProps,
} from '@/components/patterns'
import { BrandPage, BrandPageGate, type ActiveBusiness } from '@/components/brand/brand-page'
import { hasBrandPermission } from '@/components/brand/brand-access'
import { campaignBadge } from '@/components/brand/campaign-status'
import { formatCount, formatPercent, clickThroughRate } from '@/components/brand/format'
import {
  useGetBrandProductsQuery,
  useGetBusinessAnalyticsQuery,
  useGetBusinessInquiriesQuery,
  useGetBusinessListingsQuery,
  useGetCampaignsQuery,
  useGetServicesQuery,
} from '@/features/business/api'
import type { BusinessCategory } from '@/entities/business/model'
import { formatRelativeTime, useNow } from '@/shared/lib/relative-time'
import { cn } from '@/lib/utils'

type FirstItemKind = 'service' | 'listing' | 'product'

const SERVICE_CATEGORIES: BusinessCategory[] = ['SERVICE_STORE', 'MECHANIC', 'CONSULTATION']

/** What "your first item" means for this kind of business, and where to create it. */
function firstItemKind(categories: readonly BusinessCategory[]): FirstItemKind {
  const primary = categories[0]
  if (primary && SERVICE_CATEGORIES.includes(primary)) return 'service'
  if (primary === 'MARKETPLACE_SELLER') return 'listing'
  return 'product'
}

const FIRST_ITEM: Record<FirstItemKind, { action: string; step: string; href: string }> = {
  service: { action: 'Add service', step: 'Add your first service', href: '/brand/services/create' },
  listing: {
    action: 'New listing',
    step: 'Post your first marketplace listing',
    href: '/brand/marketplace/create',
  },
  product: { action: 'Add product', step: 'Add your first product', href: '/brand/products/create' },
}

const VERIFICATION = {
  APPROVED: { label: 'Verified', tone: 'live' },
  SUBMITTED: { label: 'In review', tone: 'info' },
  REJECTED: { label: 'Changes requested', tone: 'danger' },
  PENDING: { label: 'Not verified', tone: 'neutral' },
} as const

export default function BrandDashboardPage() {
  return <BrandPageGate skeletonRows={4}>{(active) => <Dashboard {...active} />}</BrandPageGate>
}

function Dashboard({ business, businessId, viewer }: ActiveBusiness) {
  const now = useNow()
  const canListings = hasBrandPermission(viewer, 'business:manage_listings')
  const canDeals = hasBrandPermission(viewer, 'business:manage_deals')
  const canAnalytics = hasBrandPermission(viewer, 'business:view_analytics')
  const canSettings = hasBrandPermission(viewer, 'business:manage_settings')

  const categories = (business.categories ?? []) as BusinessCategory[]
  const kind = firstItemKind(categories)
  const first = FIRST_ITEM[kind]

  const analytics = useGetBusinessAnalyticsQuery(businessId, { skip: !canAnalytics })
  const campaigns = useGetCampaignsQuery(businessId, { skip: !canDeals })
  const inquiries = useGetBusinessInquiriesQuery(businessId, { skip: !canDeals })
  const services = useGetServicesQuery(businessId, {
    skip: !canListings || kind !== 'service',
  })
  const products = useGetBrandProductsQuery(businessId, {
    skip: !canListings || kind !== 'product',
  })
  const listings = useGetBusinessListingsQuery(
    { businessId, page: 1, limit: 1 },
    { skip: !canListings || kind !== 'listing' },
  )

  const firstItemQuery =
    kind === 'service' ? services : kind === 'product' ? products : listings
  const firstItemCount =
    kind === 'service'
      ? services.data?.length
      : kind === 'product'
        ? products.data?.length
        : listings.data?.pagination.total

  const profileComplete =
    !!business.description?.trim() && !!(business.phone?.trim() || business.email?.trim())
  const verification = VERIFICATION[business.verification] ?? VERIFICATION.PENDING
  const verificationDone =
    business.verification === 'SUBMITTED' || business.verification === 'APPROVED'

  const steps = [
    {
      key: 'profile',
      label: 'Complete your business profile',
      detail: profileComplete
        ? undefined
        : 'A description and a phone number or email are needed before review.',
      done: profileComplete,
      href: canSettings ? '/brand/settings' : undefined,
    },
    ...(canListings
      ? [
          {
            key: 'first',
            label: first.step,
            detail: undefined,
            done: (firstItemCount ?? 0) > 0,
            loading: firstItemQuery.isLoading,
            href: first.href,
          },
        ]
      : []),
    {
      key: 'verify',
      label: 'Submit for verification',
      detail:
        business.verification === 'REJECTED'
          ? business.verificationNotes || 'The review team asked for changes.'
          : business.verification === 'SUBMITTED'
            ? 'Submitted. The Revvie team reviews it before your business appears in discovery.'
            : 'Verified businesses appear in rider discovery.',
      done: verificationDone,
      href: canSettings ? '/brand/settings#verification' : undefined,
    },
  ]
  const setupComplete = steps.every((s) => s.done) && business.verification === 'APPROVED'

  const campaignList = campaigns.data ?? []
  const liveCampaigns = campaignList.filter(
    (c) => campaignBadge(c, business.verification === 'APPROVED').live,
  ).length
  const openInquiries = (inquiries.data ?? []).filter((i) => i.status === 'OPEN')

  const stats: (StatCardProps & { key: string })[] = []
  if (canDeals) {
    stats.push(
      {
        key: 'inquiries',
        label: 'Open inquiries',
        value: inquiries.isError ? null : openInquiries.length,
        loading: inquiries.isLoading,
      },
      {
        key: 'live',
        label: 'Live campaigns',
        value: campaigns.isError ? null : liveCampaigns,
        qualifier: campaigns.data ? `${campaignList.length} in total` : undefined,
        loading: campaigns.isLoading,
      },
    )
  }
  if (canAnalytics) {
    const a = analytics.data
    stats.push(
      {
        key: 'impressions',
        label: 'Ad impressions',
        value: a?.totalImpressions ?? null,
        qualifier: 'All time',
        loading: analytics.isLoading,
      },
      {
        key: 'ctr',
        label: 'Click-through rate',
        value: a ? formatPercent(clickThroughRate(a.totalClicks, a.totalImpressions)) : null,
        qualifier: a ? `${formatCount(a.totalClicks)} clicks, all time` : undefined,
        loading: analytics.isLoading,
      },
    )
  }

  const topCampaigns = [...campaignList]
    .filter((c) => c.impressionCount > 0)
    .sort((a, b) => b.impressionCount - a.impressionCount)
    .slice(0, 5)
  const maxImpressions = topCampaigns[0]?.impressionCount ?? 0

  return (
    <BrandPage>
      <PageHeader
        title={business.displayName}
        description={business.tagline || undefined}
        actions={
          <>
            {/* The sidebar carries it from lg up. */}
            <Badge tone={verification.tone} dot className="lg:hidden">
              {verification.label}
            </Badge>
            {canListings && (
              <Button asChild>
                <Link href={first.href}>
                  <PlusIcon size={18} aria-hidden />
                  {first.action}
                </Link>
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-col gap-8">
        {!setupComplete && (
          <section aria-labelledby="setup-heading">
            <SectionHeader id="setup-heading" title="Get set up" />
            <Card padding="none">
              <ol className="divide-y divide-hairline">
                {steps.map((step) => {
                  const body = (
                    <>
                      {step.done ? (
                        <CheckCircleIcon
                          size={22}
                          weight="fill"
                          className="mt-0.5 shrink-0 text-brand-primary"
                          aria-hidden
                        />
                      ) : step.key === 'verify' && business.verification === 'REJECTED' ? (
                        <WarningCircleIcon
                          size={22}
                          className="mt-0.5 shrink-0 text-error-text"
                          aria-hidden
                        />
                      ) : (
                        <CircleIcon
                          size={22}
                          className="mt-0.5 shrink-0 text-text-muted"
                          aria-hidden
                        />
                      )}
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span
                          className={cn(
                            'type-title-sm',
                            step.done ? 'text-text-secondary' : 'text-text-primary',
                          )}
                        >
                          {step.label}
                          <span className="sr-only">{step.done ? ' (done)' : ' (to do)'}</span>
                        </span>
                        {step.detail && (
                          <span className="type-caption text-text-secondary">{step.detail}</span>
                        )}
                      </span>
                      {!step.done && step.href && (
                        <ArrowRightIcon
                          size={18}
                          className="mt-0.5 shrink-0 text-text-muted"
                          aria-hidden
                        />
                      )}
                    </>
                  )
                  return (
                    <li key={step.key}>
                      {!step.done && step.href ? (
                        <Link
                          href={step.href}
                          className="flex min-h-14 items-start gap-3 px-4 py-3 transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary"
                        >
                          {body}
                        </Link>
                      ) : (
                        <div className="flex min-h-14 items-start gap-3 px-4 py-3">{body}</div>
                      )}
                    </li>
                  )
                })}
              </ol>
            </Card>
          </section>
        )}

        {stats.length > 0 && (
          <section aria-label="Key numbers">
            <StatStrip items={stats} />
            {analytics.isError && (
              <ErrorState
                variant="banner"
                what="load analytics"
                error={analytics.error}
                onRetry={analytics.refetch}
                retrying={analytics.isFetching}
                className="mt-3"
              />
            )}
          </section>
        )}

        {canDeals && (
          // grid-cols-1, so one long line of a rider's message cannot widen the page on a phone.
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <section aria-labelledby="inquiries-heading">
              <SectionHeader
                id="inquiries-heading"
                title="Open inquiries"
                action={
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/brand/messages">See all</Link>
                  </Button>
                }
              />
              {inquiries.isLoading ? (
                <ListSkeleton />
              ) : inquiries.isError ? (
                <ErrorState
                  variant="panel"
                  what="load inquiries"
                  error={inquiries.error}
                  onRetry={inquiries.refetch}
                  retrying={inquiries.isFetching}
                />
              ) : openInquiries.length === 0 ? (
                <EmptyState
                  title="No open inquiries"
                  description="Questions riders send to your business appear here."
                />
              ) : (
                <Card padding="none">
                  <ul className="divide-y divide-hairline">
                    {openInquiries.slice(0, 4).map((inq) => (
                      <li key={inq.id}>
                        <Link
                          href={`/brand/messages?inquiry=${inq.id}`}
                          className="flex min-h-14 flex-col gap-0.5 px-4 py-3 transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary"
                        >
                          <span className="flex items-baseline justify-between gap-3">
                            <span className="truncate type-title-sm text-text-primary">
                              {inq.subject}
                            </span>
                            <span className="shrink-0 type-caption text-text-muted">
                              {formatRelativeTime(inq.createdAt, now)}
                            </span>
                          </span>
                          <span className="truncate type-caption text-text-secondary">
                            {inq.fromUser?.name || 'A rider'} · {inq.message}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </section>

            <section aria-labelledby="campaigns-heading">
              <SectionHeader
                id="campaigns-heading"
                title="Campaign reach"
                description="Impressions per campaign, all time."
                action={
                  <Button asChild variant="ghost" size="sm">
                    <Link href={canAnalytics ? '/brand/analytics' : '/brand/campaigns'}>
                      {canAnalytics ? 'Analytics' : 'Campaigns'}
                    </Link>
                  </Button>
                }
              />
              {campaigns.isLoading ? (
                <ListSkeleton />
              ) : campaigns.isError ? (
                <ErrorState
                  variant="panel"
                  what="load campaigns"
                  error={campaigns.error}
                  onRetry={campaigns.refetch}
                  retrying={campaigns.isFetching}
                />
              ) : topCampaigns.length === 0 ? (
                <EmptyState
                  title={campaignList.length === 0 ? 'No campaigns yet' : 'No impressions yet'}
                  description={
                    campaignList.length === 0
                      ? 'Campaigns put your brand in front of riders inside the app after review.'
                      : 'Impressions appear once an approved campaign is shown to riders.'
                  }
                  action={
                    campaignList.length === 0 ? (
                      <Button asChild size="sm" variant="secondary">
                        <Link href="/brand/campaigns/create">New campaign</Link>
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <Card padding="none">
                  <ul className="divide-y divide-hairline">
                    {topCampaigns.map((c) => (
                      <li key={c.id} className="flex flex-col gap-2 px-4 py-3">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="truncate type-title-sm text-text-primary">
                            {c.title}
                          </span>
                          <span className="shrink-0 type-metric-sm text-text-primary">
                            {formatCount(c.impressionCount)}
                          </span>
                        </span>
                        <span
                          aria-hidden
                          className="block h-1.5 overflow-hidden rounded-full bg-elevated"
                        >
                          <span
                            className="block h-full rounded-full bg-brand-primary"
                            style={{
                              width: `${maxImpressions ? Math.max(2, (c.impressionCount / maxImpressions) * 100) : 0}%`,
                            }}
                          />
                        </span>
                        <span className="type-caption text-text-secondary">
                          {formatCount(c.clickCount)} clicks ·{' '}
                          {formatPercent(clickThroughRate(c.clickCount, c.impressionCount))}{' '}
                          click-through
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </section>
          </div>
        )}
      </div>
    </BrandPage>
  )
}

function ListSkeleton() {
  return (
    <Card padding="none" aria-hidden>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="flex flex-col gap-2 border-b border-hairline px-4 py-3 last:border-b-0">
          <Skeleton className="h-4 w-2/3 rounded-[8px]" />
          <Skeleton className="h-3 w-1/2 rounded-[6px]" />
        </div>
      ))}
    </Card>
  )
}
