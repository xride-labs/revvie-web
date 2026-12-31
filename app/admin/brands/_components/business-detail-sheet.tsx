'use client'

import Link from 'next/link'
import { ArrowSquareOutIcon, FileTextIcon, PencilSimpleIcon } from '@phosphor-icons/react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState, KeyValueList } from '@/components/patterns'
import { useConsumerHref } from '@/components/admin/admin-viewer'
import type { PendingBusiness } from '@/entities/admin/model'
import { useGetAdminBusinessQuery } from '@/features/admin/api/moderation'
import { initials } from '@/shared/lib/initials'

import { AdminDetailSheet } from '../../_components/admin-detail-sheet'
import {
  BUSINESS_STATUS,
  CAMPAIGN_STATUS,
  formatDate,
  humanize,
  statusStyle,
} from '../../_lib/moderation'
import { discountValueLabel } from '../_lib/commerce-forms'

/**
 * Full business record (`GET /admin/businesses/:id`): profile, verification documents and
 * the business's campaigns and discounts. Approve / reject only while it awaits review.
 */
export function BusinessDetailSheet({
  business,
  onOpenChange,
  onEdit,
  onApprove,
  onReject,
  busy,
}: {
  business: PendingBusiness | null
  onOpenChange: (open: boolean) => void
  onEdit: (id: string) => void
  onApprove: (b: PendingBusiness) => void
  onReject: (b: PendingBusiness) => void
  busy: boolean
}) {
  const q = useGetAdminBusinessQuery(business?.id ?? '', { skip: !business })
  const toConsumer = useConsumerHref()
  if (!business)
    return <AdminDetailSheet open={false} onOpenChange={onOpenChange} title="" />
  // `data` would be the business looked at before this one until this one arrives.
  const d = q.currentData
  const status = statusStyle(BUSINESS_STATUS, d?.verification ?? business.verification)
  const awaiting = (d?.verification ?? business.verification) === 'SUBMITTED'
  const docs = d?.documents ?? business.documents ?? []

  return (
    <AdminDetailSheet
      open
      onOpenChange={onOpenChange}
      title={d?.displayName ?? business.displayName}
      description={`/${business.slug}`}
      leading={
        <Avatar className="size-12 rounded-sm">
          {business.logoUrl && (
            <AvatarImage src={business.logoUrl} alt="" className="object-cover" />
          )}
          <AvatarFallback className="rounded-sm">
            {initials(business.displayName)}
          </AvatarFallback>
        </Avatar>
      }
      badges={
        <Badge tone={status.tone} size="sm">
          {status.label}
        </Badge>
      }
      footer={
        <>
          <Button variant="secondary" asChild>
            <Link href={toConsumer(`/b/${business.id}`)}>
              <ArrowSquareOutIcon size={18} aria-hidden />
              Public page
            </Link>
          </Button>
          <Button
            variant="secondary"
            onClick={() => onEdit(business.id)}
            disabled={!d || busy}
          >
            <PencilSimpleIcon size={18} aria-hidden />
            Edit
          </Button>
          {awaiting && (
            <>
              <Button
                variant="destructive-soft"
                onClick={() => onReject(business)}
                disabled={busy}
              >
                Reject
              </Button>
              <Button onClick={() => onApprove(business)} disabled={busy}>
                Approve
              </Button>
            </>
          )}
        </>
      }
    >
      {q.isError ? (
        <ErrorState
          variant="inline"
          what="load this business"
          error={q.error}
          onRetry={() => void q.refetch()}
          retrying={q.isFetching}
        />
      ) : d ? (
        <>
          {d.tagline && <p className="type-body text-text-primary">{d.tagline}</p>}
          {d.description && (
            <p className="whitespace-pre-line type-body-dense text-text-secondary">
              {d.description}
            </p>
          )}
          <KeyValueList
            columns={2}
            items={[
              { label: 'Owner', value: d.owner?.name || null },
              {
                label: 'Owner email',
                value: d.owner?.email || null,
                copyable: d.owner?.email ?? undefined,
              },
              {
                label: 'Categories',
                value: d.categories?.length
                  ? d.categories.map(humanize).join(', ')
                  : null,
              },
              { label: 'Plan', value: d.brandTier ? humanize(d.brandTier) : null },
              { label: 'Contact email', value: d.email || null },
              { label: 'Phone', value: d.phone || null },
              { label: 'Website', value: d.websiteUrl || null },
              {
                label: 'Location',
                value: [d.city, d.region, d.country].filter(Boolean).join(', ') || null,
              },
              { label: 'Created', value: formatDate(d.createdAt) },
              { label: 'Business ID', value: d.id, copyable: d.id, mono: true },
            ]}
          />

          <section className="flex flex-col gap-2">
            <h3 className="type-label text-text-muted">Verification</h3>
            {d.verificationNotes && (
              <p className="whitespace-pre-line type-body-dense text-text-secondary">
                {d.verificationNotes}
              </p>
            )}
            {docs.length > 0 ? (
              <ul className="flex flex-col divide-y divide-hairline">
                {docs.map((doc, i) => (
                  <li key={`${doc.type}-${i}`}>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-11 items-center gap-2 type-body-dense text-text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand-primary"
                    >
                      <FileTextIcon
                        size={18}
                        aria-hidden
                        className="text-text-secondary"
                      />
                      {humanize(doc.type)}
                      <span className="type-caption text-text-muted">
                        {doc.uploadedAt ? `Uploaded ${formatDate(doc.uploadedAt)}` : ''}
                      </span>
                      <ArrowSquareOutIcon
                        size={16}
                        aria-hidden
                        className="ml-auto text-text-muted"
                      />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="type-body-dense text-text-muted">No documents uploaded.</p>
            )}
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="type-label text-text-muted">
              Ad campaigns ({d.campaigns?.length ?? 0})
            </h3>
            {d.campaigns?.length ? (
              <ul className="flex flex-col divide-y divide-hairline">
                {d.campaigns.map((c) => {
                  const st = statusStyle(CAMPAIGN_STATUS, c.status)
                  return (
                    <li
                      key={c.id}
                      className="flex min-h-11 items-center justify-between gap-3 py-2"
                    >
                      <span className="min-w-0">
                        <span className="block truncate type-title-sm text-text-primary">
                          {c.title}
                        </span>
                        <span className="block type-caption text-text-muted">
                          {formatDate(c.startsAt) ?? '—'} to {formatDate(c.endsAt) ?? '—'}
                        </span>
                      </span>
                      <Badge tone={st.tone} size="sm">
                        {st.label}
                      </Badge>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="type-body-dense text-text-muted">No campaigns.</p>
            )}
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="type-label text-text-muted">
              Discounts ({d.discounts?.length ?? 0})
            </h3>
            {d.discounts?.length ? (
              <ul className="flex flex-col divide-y divide-hairline">
                {d.discounts.map((x) => (
                  <li
                    key={x.id}
                    className="flex min-h-11 items-center justify-between gap-3 py-2"
                  >
                    <span className="min-w-0">
                      <span className="block truncate type-title-sm text-text-primary">
                        {x.title}
                      </span>
                      <span className="block type-caption text-text-muted">
                        {discountValueLabel(x)} · until {formatDate(x.validUntil) ?? '—'}
                      </span>
                    </span>
                    {x.isFeatured && (
                      <Badge tone="neutral" appearance="outline" size="sm">
                        Featured
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="type-body-dense text-text-muted">No discounts.</p>
            )}
          </section>
        </>
      ) : (
        <div className="flex flex-col gap-3" role="status" aria-label="Loading business">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full rounded-sm" />
          ))}
        </div>
      )}
    </AdminDetailSheet>
  )
}
