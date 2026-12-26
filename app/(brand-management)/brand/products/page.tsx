'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { EyeSlashIcon, PlusIcon, StarIcon, TrashIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  StatStrip,
  TableSkeletonRows,
} from '@/components/patterns'
import { Table, TableBody } from '@/components/ui/table'
import { BulkActionBar } from '@/components/bulk-action-bar'
import { BrandPage, BrandPageGate, type ActiveBusiness } from '@/components/brand/brand-page'
import { isBusinessOwner } from '@/components/brand/brand-access'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import { usePerformBrandManagerBulkActionMutation } from '@/features/admin/api'
import {
  useDeleteBrandProductMutation,
  useGetBrandProductsQuery,
  useUpdateBrandProductMutation,
} from '@/features/business/api'
import type {
  BrandProduct,
  BrandProductCategory,
  ProductAvailability,
} from '@/entities/business/model'
import { useBulkSelection } from '@/hooks/use-bulk-selection'

import { ProductFilters } from './_components/product-filters'
import { ProductForm } from './_components/product-form'
import { ProductTable } from './_components/product-table'
import { CATALOGUE_COPY, productToFormValues, toProductPayload } from './_lib/product-form'

export default function BrandProductsPage() {
  return <BrandPageGate>{(active) => <Products {...active} />}</BrandPageGate>
}

type BulkAction = 'feature' | 'hide' | 'delete'

function Products({ business, businessId, viewer }: ActiveBusiness) {
  const copy = CATALOGUE_COPY[business.categories?.[0] ?? 'BRAND'] ?? CATALOGUE_COPY.BRAND
  const products = useGetBrandProductsQuery(businessId)
  const [updateProduct, { isLoading: updating }] = useUpdateBrandProductMutation()
  const [deleteProduct, { isLoading: deleting }] = useDeleteBrandProductMutation()
  const [performBulk] = usePerformBrandManagerBulkActionMutation()
  // The bulk endpoint only acts on businesses the caller owns (bulkActions.ts).
  const canBulk = isBusinessOwner(viewer)

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<BrandProductCategory | 'ALL'>('ALL')
  const [availability, setAvailability] = useState<ProductAvailability | 'ALL'>('ALL')
  const [editTarget, setEditTarget] = useState<BrandProduct | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BrandProduct | null>(null)
  const [bulkBusy, setBulkBusy] = useState<BulkAction | null>(null)
  const [bulkConfirm, setBulkConfirm] = useState(false)
  const sel = useBulkSelection()

  const list = useMemo(() => products.data ?? [], [products.data])
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return list.filter(
      (p) =>
        (!q || p.title.toLowerCase().includes(q) || (p.sku ?? '').toLowerCase().includes(q)) &&
        (category === 'ALL' || p.category === category) &&
        (availability === 'ALL' || p.availability === availability),
    )
  }, [list, search, category, availability])
  const categoryCounts = useMemo(() => {
    const m = new Map<BrandProductCategory, number>()
    for (const p of list) m.set(p.category, (m.get(p.category) ?? 0) + 1)
    return m
  }, [list])
  const filteredIds = filtered.map((p) => p.id)

  const patch = async (
    p: BrandProduct,
    data: { isActive?: boolean; isFeatured?: boolean },
    done: string,
  ) => {
    try {
      await updateProduct({ businessId, productId: p.id, data }).unwrap()
      toastSuccess(done)
    } catch (err) {
      toastFailure('update the product', err)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteProduct({ businessId, productId: deleteTarget.id }).unwrap()
      toastSuccess('Product deleted')
      setDeleteTarget(null)
    } catch (err) {
      toastFailure('delete the product', err)
    }
  }

  const runBulk = async (action: BulkAction) => {
    const ids = sel.selectedIds
    if (ids.length === 0) return
    setBulkBusy(action)
    try {
      const result = await performBulk({ module: 'brand-products', action, ids }).unwrap()
      await products.refetch()
      sel.clear()
      setBulkConfirm(false)
      const verb = action === 'feature' ? 'featured' : action === 'hide' ? 'hidden' : 'deleted'
      toastSuccess(
        result.processed === ids.length
          ? `${result.processed} ${result.processed === 1 ? 'product' : 'products'} ${verb}`
          : `${result.processed} of ${ids.length} products ${verb}`,
      )
    } catch (err) {
      toastFailure(`${action} the selected products`, err)
    } finally {
      setBulkBusy(null)
    }
  }

  const inStock = list.filter((p) => p.availability === 'IN_STOCK').length
  const hidden = list.filter((p) => !p.isActive).length
  const featured = list.filter((p) => p.isFeatured).length

  return (
    <BrandPage>
      <PageHeader
        title={copy.title}
        description="Your catalogue on your business page. For things you want to sell on the Revvie marketplace, use Marketplace."
        actions={
          list.length > 0 ? (
            <Button asChild>
              <Link href="/brand/products/create">
                <PlusIcon size={18} aria-hidden />
                {copy.addLabel}
              </Link>
            </Button>
          ) : undefined
        }
      />

      {products.isError ? (
        <ErrorState
          variant="panel"
          what="load products"
          error={products.error}
          onRetry={products.refetch}
          retrying={products.isFetching}
        />
      ) : !products.isLoading && list.length === 0 ? (
        <EmptyState
          art="package"
          title={`No ${copy.noun}s yet`}
          description="Add what you make or stock, with photos, price and availability."
          action={
            <Button asChild size="sm">
              <Link href="/brand/products/create">{copy.addLabel}</Link>
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          <StatStrip
            items={[
              { key: 'total', label: 'In catalogue', value: products.isLoading ? null : list.length, loading: products.isLoading },
              { key: 'stock', label: 'In stock', value: products.isLoading ? null : inStock, loading: products.isLoading },
              { key: 'hidden', label: 'Hidden', value: products.isLoading ? null : hidden, loading: products.isLoading },
              { key: 'featured', label: 'Featured', value: products.isLoading ? null : featured, loading: products.isLoading },
            ]}
          />

          <ProductFilters
            search={search}
            onSearchChange={setSearch}
            category={category}
            onCategoryChange={setCategory}
            availability={availability}
            onAvailabilityChange={setAvailability}
            categoryCounts={categoryCounts}
          />

          <Card padding="none" className="overflow-hidden">
            {products.isLoading ? (
              <Table>
                <TableBody>
                  <TableSkeletonRows columns={6} rows={5} />
                </TableBody>
              </Table>
            ) : filtered.length === 0 ? (
              <EmptyState
                bare
                title="Nothing matches these filters"
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSearch('')
                      setCategory('ALL')
                      setAvailability('ALL')
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <ProductTable
                products={filtered}
                selectable={canBulk}
                isSelected={sel.isSelected}
                allSelected={sel.allSelected(filteredIds)}
                someSelected={sel.someSelected(filteredIds)}
                onToggle={sel.toggle}
                onToggleAll={() => sel.toggleAll(filteredIds)}
                onEdit={setEditTarget}
                onToggleFeatured={(p) =>
                  void patch(
                    p,
                    { isFeatured: !p.isFeatured },
                    p.isFeatured ? 'Removed from featured' : 'Product featured',
                  )
                }
                onToggleActive={(p) =>
                  void patch(
                    p,
                    { isActive: !p.isActive },
                    p.isActive ? 'Product hidden from riders' : 'Product visible to riders',
                  )
                }
                onDelete={setDeleteTarget}
              />
            )}
          </Card>
        </div>
      )}

      {canBulk && (
        <BulkActionBar
          count={sel.count}
          busyKey={bulkBusy}
          onClear={sel.clear}
          actions={[
            {
              key: 'feature',
              label: 'Feature',
              variant: 'secondary',
              icon: <StarIcon size={16} aria-hidden />,
              onClick: () => runBulk('feature'),
            },
            {
              key: 'hide',
              label: 'Hide',
              variant: 'secondary',
              icon: <EyeSlashIcon size={16} aria-hidden />,
              onClick: () => runBulk('hide'),
            },
            {
              key: 'delete',
              label: 'Delete',
              variant: 'destructive',
              icon: <TrashIcon size={16} aria-hidden />,
              onClick: () => setBulkConfirm(true),
            },
          ]}
        />
      )}

      <Dialog open={!!editTarget} onOpenChange={(o) => !o && !updating && setEditTarget(null)}>
        <DialogContent size="lg" className="max-h-[calc(100dvh-48px)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit {copy.noun}</DialogTitle>
            <DialogDescription>{editTarget?.title}</DialogDescription>
          </DialogHeader>
          {editTarget && (
            <ProductForm
              key={editTarget.id}
              initialValues={productToFormValues(editTarget)}
              submitLabel="Save changes"
              submitting={updating}
              onCancel={() => setEditTarget(null)}
              onSubmit={async (values) => {
                try {
                  await updateProduct({
                    businessId,
                    productId: editTarget.id,
                    data: toProductPayload(values, editTarget.specs),
                  }).unwrap()
                  toastSuccess('Product updated')
                  setEditTarget(null)
                } catch (err) {
                  toastFailure('update the product', err)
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
        title={`Delete this ${copy.noun}?`}
        description={`"${deleteTarget?.title ?? ''}" is removed from your catalogue. This can't be undone.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />

      <ConfirmDialog
        open={bulkConfirm}
        onOpenChange={setBulkConfirm}
        destructive
        title={`Delete ${sel.count} ${sel.count === 1 ? copy.noun : `${copy.noun}s`}?`}
        description="They are removed from your catalogue. This can't be undone."
        confirmLabel="Delete"
        loading={bulkBusy === 'delete'}
        onConfirm={() => runBulk('delete')}
      />
    </BrandPage>
  )
}
