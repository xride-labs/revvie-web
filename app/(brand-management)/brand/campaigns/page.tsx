'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ChartBarIcon,
  MegaphoneIcon,
  PauseIcon,
  PencilSimpleIcon,
  PlayIcon,
  PlusIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  RowActions,
} from '@/components/patterns'
import {
  BrandPage,
  BrandPageGate,
  type ActiveBusiness,
} from '@/components/brand/brand-page'
import {
  AD_SLOT_LABEL,
  campaignBadge,
  campaignState,
  canEditCampaign,
} from '@/components/brand/campaign-status'
import { audienceSummary } from '@/components/brand/campaign-audience'
import {
  clickThroughRate,
  formatCount,
  formatDateRange,
  formatPaise,
  formatPercent,
} from '@/components/brand/format'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import {
  useDeleteCampaignMutation,
  useGetCampaignsQuery,
  useSetCampaignRunningMutation,
  useUpdateCampaignMutation,
  useUploadCampaignImageMutation,
} from '@/features/business/api'
import type { AdCampaign } from '@/entities/business/model'

import { CampaignFigures } from './_components/campaign-figures'
import { CampaignForm } from './_components/campaign-form'
import {
  campaignToFormValues,
  toCampaignPayload,
  withHostedImage,
} from './_lib/campaign-form'

export default function BrandCampaignsPage() {
  return <BrandPageGate>{(active) => <Campaigns {...active} />}</BrandPageGate>
}

function Campaigns({ business, businessId }: ActiveBusiness) {
  const campaigns = useGetCampaignsQuery(businessId)
  const [updateCampaign, { isLoading: saving }] = useUpdateCampaignMutation()
  const [deleteCampaign, { isLoading: deleting }] = useDeleteCampaignMutation()
  const [uploadImage, { isLoading: uploading }] = useUploadCampaignImageMutation()
  const [setRunning] = useSetCampaignRunningMutation()
  const [figuresTarget, setFiguresTarget] = useState<AdCampaign | null>(null)
  const [editTarget, setEditTarget] = useState<AdCampaign | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdCampaign | null>(null)

  const list = campaigns.data ?? []
  const verified = business.verification === 'APPROVED'

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteCampaign({ businessId, campaignId: deleteTarget.id }).unwrap()
      toastSuccess('Campaign deleted')
      setDeleteTarget(null)
    } catch (err) {
      toastFailure('delete the campaign', err)
    }
  }

  const handleRunning = async (c: AdCampaign, running: boolean) => {
    try {
      await setRunning({ businessId, campaignId: c.id, running }).unwrap()
      toastSuccess(running ? 'Campaign running again' : 'Campaign paused')
    } catch (err) {
      toastFailure(running ? 'resume the campaign' : 'pause the campaign', err)
    }
  }

  return (
    <BrandPage>
      <PageHeader
        title="Campaigns"
        description={
          verified
            ? 'Ads shown to riders inside the Revvie app. Every new or edited campaign is reviewed before it goes live.'
            : 'Every new or edited campaign is reviewed. Riders only see ads once your business is verified.'
        }
        actions={
          list.length > 0 ? (
            <Button asChild>
              <Link href="/brand/campaigns/create">
                <PlusIcon size={18} aria-hidden />
                New campaign
              </Link>
            </Button>
          ) : undefined
        }
      />

      {campaigns.isLoading ? (
        <Card padding="none" aria-hidden>
          {Array.from({ length: 3 }, (_, i) => (
            <div
              key={i}
              className="flex gap-4 border-b border-hairline p-4 last:border-b-0"
            >
              <Skeleton className="h-16 w-28 shrink-0 rounded-sm" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-1/2 rounded-[8px]" />
                <Skeleton className="h-3 w-1/3 rounded-[6px]" />
              </div>
            </div>
          ))}
        </Card>
      ) : campaigns.isError ? (
        <ErrorState
          variant="panel"
          what="load campaigns"
          error={campaigns.error}
          onRetry={campaigns.refetch}
          retrying={campaigns.isFetching}
        />
      ) : list.length === 0 ? (
        <EmptyState
          art="megaphone"
          title="No campaigns yet"
          description="Put your brand in front of riders in the home feed, Discover, the marketplace or after a ride."
          action={
            <Button asChild size="sm">
              <Link href="/brand/campaigns/create">New campaign</Link>
            </Button>
          }
        />
      ) : (
        <Card padding="none">
          <ul className="divide-y divide-hairline">
            {list.map((c) => {
              const ctr = clickThroughRate(c.clickCount, c.impressionCount)
              const state = campaignState(c)
              const badge = campaignBadge(c, verified)
              return (
                <li
                  key={c.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start"
                >
                  {c.imageUrl ? (
                    <img
                      src={c.imageUrl}
                      alt=""
                      className="aspect-[3/1] w-full shrink-0 rounded-sm border border-border object-cover sm:w-36"
                    />
                  ) : (
                    <div
                      aria-hidden
                      className="flex aspect-[3/1] w-full shrink-0 items-center justify-center rounded-sm border border-border bg-elevated text-text-muted sm:w-36"
                    >
                      <MegaphoneIcon size={20} />
                    </div>
                  )}
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-col gap-1">
                        <p className="type-title-sm break-words text-text-primary">
                          {c.title}
                        </p>
                        <p className="type-caption text-text-secondary">
                          {formatDateRange(c.startsAt, c.endsAt)} ·{' '}
                          {c.slots.map((s) => AD_SLOT_LABEL[s] ?? s).join(', ')}
                        </p>
                        <p className="type-caption text-text-secondary">
                          {audienceSummary(c)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Badge tone={badge.tone} size="sm">
                          {badge.label}
                        </Badge>
                        <RowActions
                          label={`Actions for ${c.title}`}
                          actions={[
                            {
                              label: 'Figures',
                              icon: ChartBarIcon,
                              onSelect: () => setFiguresTarget(c),
                            },
                            ...(state === 'ACTIVE'
                              ? [
                                  {
                                    label: 'Pause',
                                    icon: PauseIcon,
                                    onSelect: () => void handleRunning(c, false),
                                  },
                                ]
                              : state === 'PAUSED'
                                ? [
                                    {
                                      label: 'Resume',
                                      icon: PlayIcon,
                                      onSelect: () => void handleRunning(c, true),
                                    },
                                  ]
                                : []),
                            ...(canEditCampaign(state)
                              ? [
                                  {
                                    label: 'Edit',
                                    icon: PencilSimpleIcon,
                                    onSelect: () => setEditTarget(c),
                                  },
                                ]
                              : []),
                            {
                              label: 'Delete',
                              icon: TrashIcon,
                              destructive: true,
                              separated: true,
                              onSelect: () => setDeleteTarget(c),
                            },
                          ]}
                        />
                      </div>
                    </div>
                    <dl className="mt-1 flex flex-wrap gap-x-6 gap-y-1 type-caption text-text-secondary">
                      <div className="flex gap-1.5">
                        <dt>Impressions</dt>
                        <dd className="tabular-nums text-text-primary">
                          {formatCount(c.impressionCount)}
                          {c.impressionCap ? ` / ${formatCount(c.impressionCap)}` : ''}
                        </dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt>Clicks</dt>
                        <dd className="tabular-nums text-text-primary">
                          {formatCount(c.clickCount)}
                        </dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt>Click-through</dt>
                        <dd className="tabular-nums text-text-primary">
                          {formatPercent(ctr)}
                        </dd>
                      </div>
                      {c.budgetPaise > 0 && (
                        <div className="flex gap-1.5">
                          <dt>Budget</dt>
                          <dd className="tabular-nums text-text-primary">
                            {formatPaise(c.spentPaise)} of {formatPaise(c.budgetPaise)}{' '}
                            used
                          </dd>
                        </div>
                      )}
                    </dl>
                    {c.status === 'REJECTED' && (
                      <p className="mt-1 type-caption text-error-text">
                        {c.reviewNotes
                          ? `Review note: ${c.reviewNotes}`
                          : 'Rejected by the review team. Create a new campaign with the changes.'}
                      </p>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      {figuresTarget && (
        <CampaignFigures
          businessId={businessId}
          campaign={figuresTarget}
          onClose={() => setFiguresTarget(null)}
        />
      )}

      <Dialog
        open={!!editTarget}
        onOpenChange={(o) => !o && !saving && !uploading && setEditTarget(null)}
      >
        <DialogContent size="lg" className="max-h-[calc(100dvh-48px)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit campaign</DialogTitle>
            <DialogDescription>
              {editTarget?.status === 'ACTIVE'
                ? 'This campaign is approved. Saving changes sends it back to review and it does not show until it is approved again.'
                : 'Changes are reviewed before the campaign goes live.'}
            </DialogDescription>
          </DialogHeader>
          {editTarget && (
            <CampaignForm
              key={editTarget.id}
              initialValues={campaignToFormValues(editTarget)}
              submitLabel={
                editTarget.status === 'ACTIVE' ? 'Save and resubmit' : 'Save changes'
              }
              submitting={saving || uploading}
              hasPin={business.latitude != null && business.longitude != null}
              onCancel={() => setEditTarget(null)}
              onSubmit={async (values) => {
                try {
                  const hosted = await withHostedImage(values, (file) =>
                    uploadImage({ businessId, file }).unwrap(),
                  )
                  const data = toCampaignPayload(hosted)
                  await updateCampaign({
                    businessId,
                    campaignId: editTarget.id,
                    data: { ...data, impressionCap: data.impressionCap ?? null },
                  }).unwrap()
                  toastSuccess('Campaign updated')
                  setEditTarget(null)
                } catch (err) {
                  toastFailure('update the campaign', err)
                }
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        destructive
        title="Delete this campaign?"
        description={`"${deleteTarget?.title ?? ''}" and its impression and click counts are removed. This can't be undone.`}
        confirmLabel="Delete campaign"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </BrandPage>
  )
}
