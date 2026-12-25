'use client'

import * as React from 'react'
import { XIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { FieldMessage, FormField } from '@/components/ui/form-field'
import { ImageDropzone } from '@/components/ui/image-dropzone'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { compressImageDataUrl } from '@/components/brand/compress-image'
import type { BrandProductCategory, ProductAvailability } from '@/entities/business/model'

import {
  AVAILABILITY,
  MAX_PRODUCT_IMAGES,
  PRODUCT_CATEGORIES,
  validateProductForm,
  type ProductFormErrors,
  type ProductFormValues,
} from '../_lib/product-form'

/** Product fields shared by /brand/products/create and the edit dialog. */
export function ProductForm({
  initialValues,
  submitLabel,
  submitting,
  onSubmit,
  onCancel,
}: {
  initialValues: ProductFormValues
  submitLabel: string
  submitting: boolean
  onSubmit: (values: ProductFormValues) => void | Promise<void>
  onCancel?: () => void
}) {
  const [values, setValues] = React.useState(initialValues)
  const [errors, setErrors] = React.useState<ProductFormErrors>({})
  const set = (patch: Partial<ProductFormValues>) => {
    setValues((v) => ({ ...v, ...patch }))
    setErrors((e) => {
      const next = { ...e }
      for (const k of Object.keys(patch)) delete next[k as keyof ProductFormValues]
      return next
    })
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        const found = validateProductForm(values)
        setErrors(found)
        if (Object.keys(found).length > 0) {
          document.getElementById(`product-${Object.keys(found)[0]}`)?.focus()
          return
        }
        void onSubmit(values)
      }}
    >
      <FormField label="Name" error={errors.title}>
        <Input
          id="product-title"
          value={values.title}
          maxLength={200}
          onChange={(e) => set({ title: e.target.value })}
          placeholder="Carbon touring helmet, matte black"
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-[7px]">
          <Label htmlFor="product-category">Category</Label>
          <Select
            value={values.category}
            onValueChange={(v) => set({ category: v as BrandProductCategory })}
          >
            <SelectTrigger id="product-category" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRODUCT_CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-[7px]">
          <Label htmlFor="product-availability">Availability</Label>
          <Select
            value={values.availability}
            onValueChange={(v) => set({ availability: v as ProductAvailability })}
          >
            <SelectTrigger id="product-availability" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(AVAILABILITY) as ProductAvailability[]).map((a) => (
                <SelectItem key={a} value={a}>
                  {AVAILABILITY[a].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Price (₹)" optional error={errors.price}>
          <Input
            id="product-price"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={values.price}
            onChange={(e) => set({ price: e.target.value })}
          />
        </FormField>
        <FormField label="Stock" optional error={errors.stockQty}>
          <Input
            id="product-stockQty"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={values.stockQty}
            onChange={(e) => set({ stockQty: e.target.value })}
          />
        </FormField>
        <FormField label="SKU" optional error={errors.sku}>
          <Input
            id="product-sku"
            value={values.sku}
            maxLength={80}
            className="font-mono"
            onChange={(e) => set({ sku: e.target.value })}
          />
        </FormField>
      </div>

      <FormField label="Description" optional error={errors.description}>
        <Textarea
          id="product-description"
          rows={4}
          value={values.description}
          onChange={(e) => set({ description: e.target.value })}
          placeholder="Materials, sizing, certifications"
        />
      </FormField>

      <FormField
        label="Tags"
        optional
        error={errors.tags}
        hint="Separate with commas, for example touring, ECE 22.06"
      >
        <Input
          id="product-tags"
          value={values.tags}
          onChange={(e) => set({ tags: e.target.value })}
        />
      </FormField>

      <div className="flex flex-col gap-[7px]">
        <Label id="product-images-label">
          Photos{' '}
          <span className="font-sans font-normal text-text-muted">
            ({values.images.length}/{MAX_PRODUCT_IMAGES})
          </span>
        </Label>
        {values.images.length > 0 && (
          <ul aria-labelledby="product-images-label" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {values.images.map((src, i) => (
              <li key={`${i}-${src.slice(-16)}`} className="relative aspect-square overflow-hidden rounded-sm border border-border bg-elevated">
                <img src={src} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                <Button
                  type="button"
                  size="icon-sm"
                  variant="secondary"
                  className="absolute top-1 right-1"
                  aria-label={`Remove photo ${i + 1}`}
                  onClick={() => set({ images: values.images.filter((_, j) => j !== i) })}
                >
                  <XIcon size={16} />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {values.images.length < MAX_PRODUCT_IMAGES && (
          <ImageDropzone
            aspectRatio="any"
            maxSizeMB={8}
            description="Add a photo. JPG, PNG or WebP up to 8 MB"
            onUpload={async (dataUrl) => {
              const small = await compressImageDataUrl(dataUrl, { maxEdge: 1400 })
              setValues((v) =>
                v.images.length >= MAX_PRODUCT_IMAGES ? v : { ...v, images: [...v.images, small] },
              )
            }}
          />
        )}
        {errors.images ? (
          <FieldMessage error>{errors.images}</FieldMessage>
        ) : (
          <FieldMessage>The first photo is the cover. Photos are resized before saving.</FieldMessage>
        )}
        <span id="product-images" tabIndex={-1} className="sr-only">
          Photos
        </span>
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
