'use client'

import { useState } from 'react'
import { PencilSimpleIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FieldMessage, FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  ConfirmDialog,
  CopyButton,
  EmptyState,
  ErrorState,
  PageHeader,
  RowActions,
} from '@/components/patterns'
import { BrandPage, BrandPageGate, type ActiveBusiness } from '@/components/brand/brand-page'
import { formatDateRange, formatPaise } from '@/components/brand/format'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import {
  useCreateDiscountMutation,
  useDeleteDiscountMutation,
  useGetDiscountsQuery,
  useUpdateDiscountMutation,
} from '@/features/business/api'
import type { Discount } from '@/entities/business/model'

import {
  EMPTY_DISCOUNT_FORM,
  discountState,
  discountToFormValues,
  toDiscountPayload,
  validateDiscountForm,
  type DiscountFormErrors,
  type DiscountFormValues,
  type DiscountKind,
} from './_lib/discount-form'

const STATE_BADGE = {
  scheduled: { label: 'Scheduled', tone: 'info' },
  running: { label: 'Running', tone: 'live' },
  ended: { label: 'Ended', tone: 'neutral' },
} as const

export default function BrandDiscountsPage() {
  return <BrandPageGate>{(active) => <Discounts {...active} />}</BrandPageGate>
}

function discountValue(d: Discount): string {
  if (d.percentOff != null) return `${d.percentOff}% off`
  if (d.amountOffPaise != null) return `${formatPaise(d.amountOffPaise)} off`
  return '—'
}

function Discounts({ businessId }: ActiveBusiness) {
  const discounts = useGetDiscountsQuery(businessId)
  const [deleteDiscount, { isLoading: deleting }] = useDeleteDiscountMutation()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Discount | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Discount | null>(null)
  const list = discounts.data ?? []

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteDiscount({ businessId, discountId: deleteTarget.id }).unwrap()
      toastSuccess('Discount deleted')
      setDeleteTarget(null)
    } catch (err) {
      toastFailure('delete the discount', err)
    }
  }

  return (
    <BrandPage>
      <PageHeader
        title="Discounts"
        description="Promo codes and deals riders see on your business page and in the app's offers."
        actions={
          list.length > 0 ? (
            <Button onClick={openCreate}>
              <PlusIcon size={18} aria-hidden />
              New discount
            </Button>
          ) : undefined
        }
      />

      {discounts.isLoading ? (
        <Card padding="none" aria-hidden>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2 border-b border-hairline p-4 last:border-b-0">
              <Skeleton className="h-4 w-1/3 rounded-[8px]" />
              <Skeleton className="h-3 w-1/2 rounded-[6px]" />
            </div>
          ))}
        </Card>
      ) : discounts.isError ? (
        <ErrorState
          variant="panel"
          what="load discounts"
          error={discounts.error}
          onRetry={discounts.refetch}
          retrying={discounts.isFetching}
        />
      ) : list.length === 0 ? (
        <EmptyState
          art="ticket"
          title="No discounts yet"
          description="Create a promo code or a deal with no code. You choose the dates it runs."
          action={
            <Button size="sm" onClick={openCreate}>
              New discount
            </Button>
          }
        />
      ) : (
        <Card padding="none">
          <ul className="divide-y divide-hairline">
            {list.map((d) => {
              const state = STATE_BADGE[discountState(d)]
              return (
                <li key={d.id} className="flex items-start gap-3 p-4">
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="type-title-sm break-words text-text-primary">{d.title}</p>
                      <Badge tone={state.tone} size="sm">
                        {state.label}
                      </Badge>
                      {d.isFeatured && (
                        <Badge tone="brand" size="sm">
                          Featured
                        </Badge>
                      )}
                    </div>
                    <p className="type-body-dense text-text-secondary">
                      <span className="font-display font-semibold text-text-primary">
                        {discountValue(d)}
                      </span>{' '}
                      · {formatDateRange(d.validFrom, d.validUntil)}
                    </p>
                    {d.code ? (
                      <div className="flex items-center gap-1">
                        <code className="rounded-xs bg-elevated px-2 py-1 font-mono text-sm text-text-primary">
                          {d.code}
                        </code>
                        <CopyButton value={d.code} what={`code ${d.code}`} />
                      </div>
                    ) : (
                      <p className="type-caption text-text-muted">No code needed</p>
                    )}
                    {d.description && (
                      <p className="type-caption text-text-secondary">{d.description}</p>
                    )}
                  </div>
                  <RowActions
                    label={`Actions for ${d.title}`}
                    actions={[
                      {
                        label: 'Edit',
                        icon: PencilSimpleIcon,
                        onSelect: () => {
                          setEditing(d)
                          setFormOpen(true)
                        },
                      },
                      {
                        label: 'Delete',
                        icon: TrashIcon,
                        destructive: true,
                        separated: true,
                        onSelect: () => setDeleteTarget(d),
                      },
                    ]}
                  />
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      <DiscountDialog
        key={editing?.id ?? 'new'}
        open={formOpen}
        onOpenChange={setFormOpen}
        businessId={businessId}
        editing={editing}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        destructive
        title="Delete this discount?"
        description={
          deleteTarget?.code
            ? `Code ${deleteTarget.code} stops working for riders. This can't be undone.`
            : 'Riders will no longer see this deal. This can’t be undone.'
        }
        confirmLabel="Delete discount"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </BrandPage>
  )
}

function DiscountDialog({
  open,
  onOpenChange,
  businessId,
  editing,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  businessId: string
  editing: Discount | null
}) {
  const [createDiscount, { isLoading: creating }] = useCreateDiscountMutation()
  const [updateDiscount, { isLoading: updating }] = useUpdateDiscountMutation()
  const saving = creating || updating
  const [values, setValues] = useState<DiscountFormValues>(() =>
    editing ? discountToFormValues(editing) : EMPTY_DISCOUNT_FORM,
  )
  const [errors, setErrors] = useState<DiscountFormErrors>({})
  const set = (patch: Partial<DiscountFormValues>) => {
    setValues((v) => ({ ...v, ...patch }))
    setErrors((e) => {
      const next = { ...e }
      for (const k of Object.keys(patch)) delete next[k as keyof DiscountFormValues]
      return next
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const found = validateDiscountForm(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      document.getElementById(`discount-${Object.keys(found)[0]}`)?.focus()
      return
    }
    const data = toDiscountPayload(values)
    try {
      if (editing) {
        await updateDiscount({ businessId, discountId: editing.id, data }).unwrap()
        toastSuccess('Discount updated')
      } else {
        await createDiscount({ businessId, data }).unwrap()
        toastSuccess('Discount created')
      }
      onOpenChange(false)
      if (!editing) setValues(EMPTY_DISCOUNT_FORM)
    } catch (err) {
      toastFailure(editing ? 'update the discount' : 'create the discount', err)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <DialogContent size="form" className="max-h-[calc(100dvh-48px)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit discount' : 'New discount'}</DialogTitle>
          <DialogDescription>Riders see the title, value and dates.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <FormField label="Title" error={errors.title}>
            <Input
              id="discount-title"
              value={values.title}
              maxLength={120}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="20% off riding jackets"
            />
          </FormField>
          <FormField
            label="Promo code"
            optional
            error={errors.code}
            hint="Leave empty for a deal that needs no code."
          >
            <Input
              id="discount-code"
              value={values.code}
              maxLength={40}
              autoCapitalize="characters"
              className="font-mono uppercase"
              onChange={(e) => set({ code: e.target.value.toUpperCase() })}
              placeholder="MONSOON20"
            />
          </FormField>

          <div className="flex flex-col gap-[7px]">
            <Label id="discount-kind-label">Discount type</Label>
            <Tabs value={values.kind} onValueChange={(k) => set({ kind: k as DiscountKind })}>
              <TabsList variant="segmented" aria-labelledby="discount-kind-label" className="w-full">
                <TabsTrigger value="percent" className="flex-1">
                  Percentage
                </TabsTrigger>
                <TabsTrigger value="amount" className="flex-1">
                  Fixed amount
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {values.kind === 'percent' ? (
            <FormField label="Percentage off" error={errors.percentOff}>
              <Input
                id="discount-percentOff"
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                step={1}
                value={values.percentOff}
                onChange={(e) => set({ percentOff: e.target.value })}
                placeholder="20"
              />
            </FormField>
          ) : (
            <FormField label="Amount off (₹)" error={errors.amountOff}>
              <Input
                id="discount-amountOff"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={values.amountOff}
                onChange={(e) => set({ amountOff: e.target.value })}
                placeholder="500"
              />
            </FormField>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Starts" error={errors.validFrom}>
              <Input
                id="discount-validFrom"
                type="date"
                value={values.validFrom}
                onChange={(e) => set({ validFrom: e.target.value })}
              />
            </FormField>
            <FormField label="Ends" error={errors.validUntil} hint="Valid to the end of this day.">
              <Input
                id="discount-validUntil"
                type="date"
                min={values.validFrom || undefined}
                value={values.validUntil}
                onChange={(e) => set({ validUntil: e.target.value })}
              />
            </FormField>
          </div>

          <FormField label="Description" optional error={errors.description}>
            <Textarea
              id="discount-description"
              rows={3}
              value={values.description}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="What it applies to and any conditions"
            />
          </FormField>

          <div className="flex items-start justify-between gap-4 rounded-sm bg-elevated px-3.5 py-3">
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="discount-isFeatured">Featured deal</Label>
              <FieldMessage>Featured deals are listed first where riders browse offers.</FieldMessage>
            </div>
            <Switch
              id="discount-isFeatured"
              checked={values.isFeatured}
              onCheckedChange={(v) => set({ isFeatured: v })}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save changes' : 'Create discount'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
