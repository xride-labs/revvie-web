'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ImageIcon, XIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FieldMessage, FormField } from '@/components/ui/form-field'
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
import { EmptyState, PageHeader } from '@/components/patterns'
import { BrandPage, BrandPageGate } from '@/components/brand/brand-page'
import { isBusinessOwner } from '@/components/brand/brand-access'
import { toast } from '@/components/ui/sonner'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import { useCreateListingMutation } from '@/features/marketplace/api'
import type { ListingCategory, ListingCondition } from '@/features/marketplace/schemas'
import { useUploadListingImageMutation } from '@/features/media/api'
import { fileToDataUrl } from '@/lib/media-utils'

// The backend create validator takes these exact enums (validators/schemas.ts).
const CATEGORIES: ListingCategory[] = ['Motorcycle', 'Gear', 'Accessories', 'Parts', 'Other']
const CONDITIONS: ListingCondition[] = ['New', 'Like New', 'Good', 'Fair', 'Poor']
const MAX_PHOTOS = 10
const MAX_PHOTO_MB = 10

interface Values {
  title: string
  description: string
  price: string
  category: ListingCategory | ''
  condition: ListingCondition
  location: string
}

type Errors = Partial<Record<keyof Values, string>>

function validate(v: Values): Errors {
  const e: Errors = {}
  const t = v.title.trim()
  if (t.length < 3) e.title = 'Enter a title of at least 3 characters.'
  else if (t.length > 200) e.title = 'Keep the title under 200 characters.'
  const price = Number(v.price)
  if (!v.price.trim() || !Number.isFinite(price) || price <= 0) e.price = 'Enter a price above 0.'
  if (!v.category) e.category = 'Choose a category.'
  if (v.description.length > 5000) e.description = 'Keep it under 5000 characters.'
  if (v.location.length > 200) e.location = 'Keep it under 200 characters.'
  return e
}

/**
 * Creates a marketplace listing (`POST /marketplace`) and uploads its photos
 * (`POST /media/upload/listing/:id`). Listings belong to the signed-in user's account; the
 * brand marketplace page lists the owner's, so only the owner can post from here.
 */
export default function CreateListingPage() {
  return (
    <BrandPageGate>
      {({ viewer }) =>
        isBusinessOwner(viewer) ? (
          <CreateListingForm />
        ) : (
          <BrandPage width="narrow">
            <EmptyState
              title="Only the business owner can post listings here"
              description="Marketplace listings are tied to the owner's Revvie account, so the brand portal shows the owner's listings."
              action={
                <Button asChild size="sm" variant="secondary">
                  <Link href="/brand/marketplace">Back to marketplace</Link>
                </Button>
              }
            />
          </BrandPage>
        )
      }
    </BrandPageGate>
  )
}

function CreateListingForm() {
  const router = useRouter()
  const fileInput = useRef<HTMLInputElement>(null)
  const [createListing] = useCreateListingMutation()
  const [uploadListingImage] = useUploadListingImageMutation()
  const [submitting, setSubmitting] = useState(false)
  const [files, setFiles] = useState<{ file: File; preview: string }[]>([])
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [values, setValues] = useState<Values>({
    title: '',
    description: '',
    price: '',
    category: '',
    condition: 'New',
    location: '',
  })
  const [errors, setErrors] = useState<Errors>({})

  // Revoke object URLs when the page unmounts.
  const filesRef = useRef(files)
  useEffect(() => {
    filesRef.current = files
  }, [files])
  useEffect(() => () => filesRef.current.forEach((f) => URL.revokeObjectURL(f.preview)), [])

  const set = (patch: Partial<Values>) => {
    setValues((v) => ({ ...v, ...patch }))
    setErrors((e) => {
      const next = { ...e }
      for (const k of Object.keys(patch)) delete next[k as keyof Values]
      return next
    })
  }

  const addFiles = (list: FileList | null) => {
    setPhotoError(null)
    const picked = Array.from(list ?? [])
    const tooBig = picked.filter((f) => f.size > MAX_PHOTO_MB * 1024 * 1024)
    const ok = picked
      .filter((f) => f.type.startsWith('image/') && f.size <= MAX_PHOTO_MB * 1024 * 1024)
      .slice(0, Math.max(0, MAX_PHOTOS - files.length))
    if (tooBig.length) setPhotoError(`Photos must be under ${MAX_PHOTO_MB} MB.`)
    setFiles((prev) => [...prev, ...ok.map((file) => ({ file, preview: URL.createObjectURL(file) }))])
  }

  const removeFile = (i: number) =>
    setFiles((prev) => {
      URL.revokeObjectURL(prev[i].preview)
      return prev.filter((_, j) => j !== i)
    })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      document.getElementById(`listing-${Object.keys(found)[0]}`)?.focus()
      return
    }
    setSubmitting(true)
    try {
      const { listing } = await createListing({
        title: values.title.trim(),
        ...(values.description.trim() ? { description: values.description.trim() } : {}),
        price: Number(values.price),
        category: values.category as ListingCategory,
        condition: values.condition,
        ...(values.location.trim() ? { locationLabel: values.location.trim() } : {}),
        currency: 'INR',
        visibility: 'PUBLIC',
      }).unwrap()

      let failed = 0
      for (const { file } of files) {
        try {
          await uploadListingImage({ listingId: listing.id, file: await fileToDataUrl(file) }).unwrap()
        } catch {
          failed += 1
        }
      }
      if (failed > 0) {
        toast.warning(`Listing published, but ${failed} of ${files.length} photos didn't upload`, {
          description: 'You can add photos to the listing from the Revvie app.',
        })
      } else {
        toastSuccess('Listing published')
      }
      router.push('/brand/marketplace')
    } catch (err) {
      toastFailure('publish the listing', err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <BrandPage width="narrow">
      <PageHeader
        back={{ href: '/brand/marketplace', label: 'Marketplace' }}
        title="New marketplace listing"
        description="Published straight away on the Revvie marketplace from your account."
      />
      <Card padding="lg">
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FormField label="Title" error={errors.title}>
            <Input
              id="listing-title"
              value={values.title}
              maxLength={200}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="Touring jacket, size L, CE level 2"
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Price (₹)" error={errors.price}>
              <Input
                id="listing-price"
                type="number"
                inputMode="decimal"
                min={0}
                step="1"
                value={values.price}
                onChange={(e) => set({ price: e.target.value })}
              />
            </FormField>
            <FormField label="Location" optional error={errors.location}>
              <Input
                id="listing-location"
                value={values.location}
                maxLength={200}
                onChange={(e) => set({ location: e.target.value })}
                placeholder="Pune"
              />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-[7px]">
              <Label htmlFor="listing-category">Category</Label>
              <Select
                value={values.category || undefined}
                onValueChange={(v) => set({ category: v as ListingCategory })}
              >
                <SelectTrigger
                  id="listing-category"
                  className="w-full"
                  aria-invalid={errors.category ? true : undefined}
                  aria-describedby={errors.category ? 'listing-category-message' : undefined}
                >
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <FieldMessage id="listing-category-message" error>
                  {errors.category}
                </FieldMessage>
              )}
            </div>
            <div className="flex flex-col gap-[7px]">
              <Label htmlFor="listing-condition">Condition</Label>
              <Select
                value={values.condition}
                onValueChange={(v) => set({ condition: v as ListingCondition })}
              >
                <SelectTrigger id="listing-condition" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONDITIONS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <FormField label="Description" optional error={errors.description}>
            <Textarea
              id="listing-description"
              rows={4}
              value={values.description}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="Condition details, what's included, pickup or shipping"
            />
          </FormField>

          <div className="flex flex-col gap-[7px]">
            <Label id="listing-photos-label">
              Photos{' '}
              <span className="font-sans font-normal text-text-muted">
                ({files.length}/{MAX_PHOTOS})
              </span>
            </Label>
            {files.length > 0 && (
              <ul aria-labelledby="listing-photos-label" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {files.map((f, i) => (
                  <li key={f.preview} className="relative aspect-square overflow-hidden rounded-sm border border-border bg-elevated">
                    <img src={f.preview} alt={`Photo ${i + 1}${i === 0 ? ', cover' : ''}`} className="size-full object-cover" />
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="secondary"
                      className="absolute top-1 right-1"
                      aria-label={`Remove photo ${i + 1}`}
                      onClick={() => removeFile(i)}
                    >
                      <XIcon size={16} />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {files.length < MAX_PHOTOS && (
              <Button
                type="button"
                variant="secondary"
                className="self-start"
                onClick={() => fileInput.current?.click()}
              >
                <ImageIcon size={18} aria-hidden />
                Add photos
              </Button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
            />
            {photoError ? (
              <FieldMessage error>{photoError}</FieldMessage>
            ) : (
              <FieldMessage>The first photo is the cover. Uploaded after the listing is created.</FieldMessage>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => router.push('/brand/marketplace')} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting} loadingText="Publishing">
              Publish listing
            </Button>
          </div>
        </form>
      </Card>
    </BrandPage>
  )
}
