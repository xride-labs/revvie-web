'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  EyeIcon,
  EyeSlashIcon,
  PencilSimpleIcon,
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
import { BrandPage, BrandPageGate, type ActiveBusiness } from '@/components/brand/brand-page'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import {
  useDeleteServiceMutation,
  useGetServicesQuery,
  useUpdateServiceMutation,
} from '@/features/business/api'
import type { ServiceListing } from '@/entities/business/model'

import {
  SERVICE_CATEGORY_LABEL,
  ServiceForm,
  serviceToFormValues,
  toServicePayload,
} from './_components/service-form'

export default function BrandServicesPage() {
  return <BrandPageGate>{(active) => <Services {...active} />}</BrandPageGate>
}

function Services({ businessId }: ActiveBusiness) {
  const services = useGetServicesQuery(businessId)
  const [updateService, { isLoading: updating }] = useUpdateServiceMutation()
  const [deleteService, { isLoading: deleting }] = useDeleteServiceMutation()
  const [editTarget, setEditTarget] = useState<ServiceListing | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ServiceListing | null>(null)
  const list = services.data ?? []

  const toggleActive = async (s: ServiceListing) => {
    try {
      await updateService({
        businessId,
        serviceId: s.id,
        data: { isActive: !s.isActive },
      }).unwrap()
      toastSuccess(s.isActive ? 'Service hidden from riders' : 'Service visible to riders')
    } catch (err) {
      toastFailure('update the service', err)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteService({ businessId, serviceId: deleteTarget.id }).unwrap()
      toastSuccess('Service deleted')
      setDeleteTarget(null)
    } catch (err) {
      toastFailure('delete the service', err)
    }
  }

  return (
    <BrandPage width="narrow">
      <PageHeader
        title="Services"
        description="Workshop and repair services riders can find on your business page."
        actions={
          list.length > 0 ? (
            <Button asChild>
              <Link href="/brand/services/create">
                <PlusIcon size={18} aria-hidden />
                Add service
              </Link>
            </Button>
          ) : undefined
        }
      />

      {services.isLoading ? (
        <Card padding="none" aria-hidden>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2 border-b border-hairline p-4 last:border-b-0">
              <Skeleton className="h-4 w-1/2 rounded-[8px]" />
              <Skeleton className="h-3 w-1/3 rounded-[6px]" />
            </div>
          ))}
        </Card>
      ) : services.isError ? (
        <ErrorState
          variant="panel"
          what="load services"
          error={services.error}
          onRetry={services.refetch}
          retrying={services.isFetching}
        />
      ) : list.length === 0 ? (
        <EmptyState
          art="wrench"
          title="No services yet"
          description="List what your workshop does, from oil changes to custom builds, with a price range and how long it takes."
          action={
            <Button asChild size="sm">
              <Link href="/brand/services/create">Add service</Link>
            </Button>
          }
        />
      ) : (
        <Card padding="none">
          <ul className="divide-y divide-hairline">
            {list.map((s) => (
              <li key={s.id} className="flex items-start gap-3 p-4">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="type-title-sm break-words text-text-primary">{s.title}</p>
                    {!s.isActive && (
                      <Badge tone="neutral" size="sm">
                        Hidden
                      </Badge>
                    )}
                  </div>
                  <p className="type-caption text-text-secondary">
                    {[SERVICE_CATEGORY_LABEL[s.category] ?? s.category, s.priceRange, s.duration]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {s.description && (
                    <p className="line-clamp-2 type-body-dense text-text-secondary">{s.description}</p>
                  )}
                </div>
                <RowActions
                  label={`Actions for ${s.title}`}
                  actions={[
                    { label: 'Edit', icon: PencilSimpleIcon, onSelect: () => setEditTarget(s) },
                    {
                      label: s.isActive ? 'Hide from riders' : 'Show to riders',
                      icon: s.isActive ? EyeSlashIcon : EyeIcon,
                      onSelect: () => void toggleActive(s),
                    },
                    {
                      label: 'Delete',
                      icon: TrashIcon,
                      destructive: true,
                      separated: true,
                      onSelect: () => setDeleteTarget(s),
                    },
                  ]}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Dialog open={!!editTarget} onOpenChange={(o) => !o && !updating && setEditTarget(null)}>
        <DialogContent size="form">
          <DialogHeader>
            <DialogTitle>Edit service</DialogTitle>
            <DialogDescription>Changes are saved to your business page.</DialogDescription>
          </DialogHeader>
          {editTarget && (
            <ServiceForm
              key={editTarget.id}
              initialValues={serviceToFormValues(editTarget)}
              submitLabel="Save changes"
              submitting={updating}
              onCancel={() => setEditTarget(null)}
              onSubmit={async (values) => {
                try {
                  await updateService({
                    businessId,
                    serviceId: editTarget.id,
                    data: toServicePayload(values),
                  }).unwrap()
                  toastSuccess('Service updated')
                  setEditTarget(null)
                } catch (err) {
                  toastFailure('update the service', err)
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
        title="Delete this service?"
        description={`"${deleteTarget?.title ?? ''}" is removed from your business page. This can't be undone.`}
        confirmLabel="Delete service"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </BrandPage>
  )
}
