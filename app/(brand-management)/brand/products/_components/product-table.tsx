'use client'

import {
  EyeIcon,
  EyeSlashIcon,
  PackageIcon,
  PencilSimpleIcon,
  StarIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { RowActions } from '@/components/patterns'
import { ContentImage } from '@/components/patterns/content-image'
import { formatCount, formatRupees } from '@/components/brand/format'
import type { BrandProduct } from '@/entities/business/model'
import { cn } from '@/lib/utils'

import { AVAILABILITY, PRODUCT_CATEGORY_LABEL, stockQtyOf } from '../_lib/product-form'

export interface ProductTableProps {
  products: BrandProduct[]
  /** Show selection checkboxes (bulk actions are owner-only). */
  selectable: boolean
  isSelected: (id: string) => boolean
  allSelected: boolean
  someSelected: boolean
  onToggle: (id: string) => void
  onToggleAll: () => void
  onEdit: (p: BrandProduct) => void
  onToggleFeatured: (p: BrandProduct) => void
  onToggleActive: (p: BrandProduct) => void
  onDelete: (p: BrandProduct) => void
}

/** The thumbnail spot of a product with no photo, or one whose photo no longer loads. */
function NoPhoto() {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xs border border-border text-text-muted">
      <PackageIcon size={18} aria-hidden />
    </span>
  )
}

export function ProductTable({
  products,
  selectable,
  isSelected,
  allSelected,
  someSelected,
  onToggle,
  onToggleAll,
  onEdit,
  onToggleFeatured,
  onToggleActive,
  onDelete,
}: ProductTableProps) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[760px]">
        <TableHeader>
          <TableRow>
            {selectable && (
              <TableHead className="w-12">
                <Checkbox
                  checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                  onCheckedChange={onToggleAll}
                  aria-label="Select all products shown"
                />
              </TableHead>
            )}
            <TableHead>Product</TableHead>
            <TableHead>Category</TableHead>
            <TableHead numeric>Price</TableHead>
            <TableHead numeric>Stock</TableHead>
            <TableHead>Availability</TableHead>
            <TableHead className="w-12">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((p) => {
            const avail = AVAILABILITY[p.availability]
            const qty = stockQtyOf(p)
            const selected = isSelected(p.id)
            return (
              <TableRow
                key={p.id}
                data-state={selected ? 'selected' : undefined}
                className={cn(selected && 'bg-brand-primary-soft')}
              >
                {selectable && (
                  <TableCell>
                    <Checkbox
                      checked={selected}
                      onCheckedChange={() => onToggle(p.id)}
                      aria-label={`Select ${p.title}`}
                    />
                  </TableCell>
                )}
                <TableCell>
                  <div className="flex min-w-0 items-center gap-3">
                    {p.images?.[0] ? (
                      <ContentImage
                        src={p.images[0]}
                        className="size-10 shrink-0 rounded-xs border border-border object-cover"
                        fallback={<NoPhoto />}
                      />
                    ) : (
                      <NoPhoto />
                    )}
                    <div className="flex min-w-0 flex-col">
                      <button
                        type="button"
                        onClick={() => onEdit(p)}
                        className="truncate text-left text-text-primary hover:underline focus-visible:outline-2 focus-visible:outline-brand-primary"
                      >
                        {p.title}
                      </button>
                      <span className="flex flex-wrap items-center gap-x-2 type-caption text-text-secondary">
                        {p.sku && <span className="font-mono">{p.sku}</span>}
                        {!p.isActive && <span>Hidden</span>}
                        {p.isFeatured && <span className="text-brand-primary-text">Featured</span>}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{PRODUCT_CATEGORY_LABEL[p.category] ?? p.category}</TableCell>
                <TableCell numeric>{p.price != null ? formatRupees(p.price) : '—'}</TableCell>
                <TableCell numeric>{qty != null ? formatCount(qty) : '—'}</TableCell>
                <TableCell>
                  <Badge tone={avail.tone} size="sm">
                    {avail.label}
                  </Badge>
                </TableCell>
                <TableCell>
                  <RowActions
                    label={`Actions for ${p.title}`}
                    actions={[
                      { label: 'Edit', icon: PencilSimpleIcon, onSelect: () => onEdit(p) },
                      {
                        label: p.isFeatured ? 'Remove from featured' : 'Feature',
                        icon: StarIcon,
                        onSelect: () => onToggleFeatured(p),
                      },
                      {
                        label: p.isActive ? 'Hide from riders' : 'Show to riders',
                        icon: p.isActive ? EyeSlashIcon : EyeIcon,
                        onSelect: () => onToggleActive(p),
                      },
                      {
                        label: 'Delete',
                        icon: TrashIcon,
                        destructive: true,
                        separated: true,
                        onSelect: () => onDelete(p),
                      },
                    ]}
                  />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
