'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'

import { ErrorState, PageHeader, describeError } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
import { toast } from '@/components/ui/sonner'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useCreateListingMutation, useUpdateListingMutation } from '@/features/marketplace/api'
import type { CreateListingInput, ListingCategory, ListingCondition } from '@/features/marketplace/schemas'
import { useUploadListingImageMutation } from '@/features/media/api'

import { ListingPhotosField, type PhotoItem } from './_components/listing-photos-field'
import { MAX_PHOTOS, preparePhotoForUpload } from './_lib/prepare-image'
import {
  PublishError,
  publishListing,
  type PublishProgress,
  type PublishState,
} from './_lib/publish-listing'

/** The backend create enum (`createListingSchema`), with buyer-facing labels. */
const CATEGORIES: Array<{ value: ListingCategory; label: string }> = [
  { value: 'Motorcycle', label: 'Motorcycle' },
  { value: 'Parts', label: 'Parts' },
  { value: 'Accessories', label: 'Accessories' },
  { value: 'Gear', label: 'Riding gear' },
  { value: 'Other', label: 'Other' },
]
const CONDITIONS: ListingCondition[] = ['New', 'Like New', 'Good', 'Fair', 'Poor']

interface FormState {
  title: string
  category: ListingCategory | ''
  condition: ListingCondition | ''
  price: string
  location: string
  description: string
  allowBids: boolean
  year: string
  make: string
  model: string
  mileageKm: string
}

type FieldErrors = Partial<Record<keyof FormState | 'photos', string>>

const EMPTY: FormState = {
  title: '',
  category: '',
  condition: '',
  price: '',
  location: '',
  description: '',
  allowBids: true,
  year: '',
  make: '',
  model: '',
  mileageKm: '',
}

const THIS_YEAR = new Date().getFullYear()

/** Client checks that mirror the backend validator, so a submit is not a guessing game. */
function validate(form: FormState): FieldErrors {
  const errors: FieldErrors = {}
  const title = form.title.trim()
  if (title.length < 3) errors.title = 'Give the listing a title of at least 3 characters'
  else if (title.length > 200) errors.title = 'Keep the title under 200 characters'
  if (!form.category) errors.category = 'Choose a category'
  if (!form.condition) errors.condition = 'Choose the condition'
  const price = Number(form.price)
  if (!form.price || !Number.isFinite(price) || price <= 0) errors.price = 'Enter a price above zero'
  if (!form.location.trim()) errors.location = 'Say where the item is, so buyers know how far it is'
  else if (form.location.trim().length > 200) errors.location = 'Keep the location under 200 characters'
  if (form.description.trim().length < 20) errors.description = 'Describe the item in at least 20 characters'
  else if (form.description.trim().length > 5000) errors.description = 'Keep the description under 5000 characters'
  if (form.category === 'Motorcycle') {
    const year = Number(form.year)
    if (form.year && (!Number.isInteger(year) || year < 1900 || year > THIS_YEAR + 1)) {
      errors.year = `Enter a year between 1900 and ${THIS_YEAR + 1}`
    }
    const km = Number(form.mileageKm)
    if (form.mileageKm && (!Number.isFinite(km) || km < 0)) errors.mileageKm = 'Enter the distance in km'
  }
  return errors
}

/** Bike facts go into `specifications` (a JSON string column) so the detail page lists them. */
function specificationsFor(form: FormState): string | undefined {
  if (form.category !== 'Motorcycle') return undefined
  const specs: Record<string, string | number> = {}
  if (form.year) specs.year = Number(form.year)
  if (form.make.trim()) specs.make = form.make.trim()
  if (form.model.trim()) specs.model = form.model.trim()
  if (form.mileageKm) specs.mileageKm = Math.round(Number(form.mileageKm))
  return Object.keys(specs).length ? JSON.stringify(specs) : undefined
}

function progressLabel(progress: PublishProgress | null): string {
  if (!progress) return 'Publishing'
  if (progress.stage === 'creating') return 'Saving listing'
  if (progress.stage === 'uploading') return `Uploading photo ${progress.photo} of ${progress.photos}`
  return 'Publishing'
}

/**
 * New marketplace listing (club console). Real create flow: a draft, the photos uploaded to
 * it through `/media/upload/listing/:id`, then publish. See `_lib/publish-listing.ts` for how
 * a failed step is retried without duplicating anything.
 */
export default function CreateListingPage() {
  const router = useRouter()
  const [createListing] = useCreateListingMutation()
  const [updateListing] = useUpdateListingMutation()
  const [uploadListingImage] = useUploadListingImageMutation()

  const [form, setForm] = React.useState<FormState>(EMPTY)
  const [errors, setErrors] = React.useState<FieldErrors>({})
  const [photos, setPhotos] = React.useState<PhotoItem[]>([])
  const [publishState, setPublishState] = React.useState<PublishState>({
    draftId: null,
    uploadedPhotoIds: [],
  })
  const [progress, setProgress] = React.useState<PublishProgress | null>(null)
  const [failure, setFailure] = React.useState<{ stage: PublishProgress['stage']; error: unknown } | null>(null)
  const submitting = progress !== null

  // Revoke preview URLs when the page goes away.
  const photosRef = React.useRef(photos)
  React.useEffect(() => {
    photosRef.current = photos
  }, [photos])
  React.useEffect(
    () => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl)),
    [],
  )

  const set =
    <K extends keyof FormState>(key: K) =>
    (value: FormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }))
      if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
    }
  const onText =
    (key: Exclude<keyof FormState, 'allowBids' | 'category' | 'condition'>) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(key)(event.target.value)

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const photo = prev.find((p) => p.id === id)
      if (photo) URL.revokeObjectURL(photo.previewUrl)
      return prev.filter((p) => p.id !== id)
    })
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (submitting) return
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) {
      const firstKey = Object.keys(found)[0]
      document.getElementById(`listing-${firstKey}`)?.focus()
      return
    }
    setFailure(null)

    const input: CreateListingInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      price: Math.round(Number(form.price)),
      currency: 'INR',
      category: form.category || undefined,
      condition: form.condition || undefined,
      locationLabel: form.location.trim(),
      allowBids: form.allowBids,
      specifications: specificationsFor(form),
      visibility: 'PUBLIC',
    }

    try {
      const { listingId } = await publishListing({
        input,
        photos,
        state: publishState,
        onProgress: setProgress,
        steps: {
          createListing: async (body) => {
            const { listing } = await createListing(body).unwrap()
            return { id: listing.id }
          },
          uploadPhoto: async (listingId, file) => {
            const dataUrl = await preparePhotoForUpload(file)
            await uploadListingImage({ listingId, file: dataUrl }).unwrap()
          },
          publishListing: async (listingId, data) => {
            await updateListing({ listingId, data }).unwrap()
          },
        },
      })
      toast.success('Listing published', { description: 'It is live in the marketplace now.' })
      router.push(`/marketplace/${listingId}`)
    } catch (error) {
      setProgress(null)
      if (error instanceof PublishError) {
        setPublishState(error.state)
        setFailure({ stage: error.stage, error: error.reason })
      } else {
        setFailure({ stage: 'creating', error })
      }
      return
    }
  }

  const failureTitle =
    failure?.stage === 'uploading'
      ? "Couldn't upload every photo"
      : failure?.stage === 'publishing'
        ? "Couldn't publish the listing"
        : "Couldn't save the listing"
  const failureBody = failure
    ? (() => {
        const { message, status } = describeError(failure.error)
        const detail = message && (status === undefined || status < 500) ? message : null
        if (failure.stage === 'creating') return detail ?? 'Nothing was saved. Check your connection and try again.'
        return `${detail ? `${detail} ` : ''}Your listing is saved as a draft that only you can see. Try again to finish publishing it.`
      })()
    : null

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        back={{ href: '/marketplace', label: 'Marketplace' }}
        title="New listing"
        description="List a motorcycle, parts or riding gear. Buyers can email you through Revvie or send an offer."
      />

      <form onSubmit={submit} noValidate className="flex flex-col gap-6" aria-busy={submitting || undefined}>
        <Card padding="lg">
          <CardHeader>
            <CardTitle>
              <h2>Photos</h2>
            </CardTitle>
            <CardDescription id="listing-photos-hint">
              Up to {MAX_PHOTOS} photos, JPG, PNG or WebP. The first one is the cover. Listings
              with clear photos get more replies.
            </CardDescription>
          </CardHeader>
          <ListingPhotosField
            photos={photos}
            uploadedIds={publishState.uploadedPhotoIds}
            disabled={submitting}
            describedBy="listing-photos-hint"
            onAdd={(items) => setPhotos((prev) => [...prev, ...items].slice(0, MAX_PHOTOS))}
            onRemove={removePhoto}
          />
        </Card>

        <Card padding="lg">
          <CardHeader>
            <CardTitle>
              <h2>Details</h2>
            </CardTitle>
          </CardHeader>
          <div className="flex flex-col gap-4">
            <FormField label="Title" error={errors.title} id="listing-title">
              <Input
                value={form.title}
                onChange={onText('title')}
                maxLength={200}
                placeholder="e.g. 2021 Royal Enfield Himalayan, single owner"
                disabled={submitting}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-[7px]">
                <Label htmlFor="listing-category">Category</Label>
                <Select
                  value={form.category}
                  onValueChange={(value) => set('category')(value as ListingCategory)}
                  disabled={submitting}
                >
                  <SelectTrigger
                    id="listing-category"
                    aria-invalid={errors.category ? true : undefined}
                    aria-describedby={errors.category ? 'listing-category-message' : undefined}
                  >
                    <SelectValue placeholder="Choose a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label}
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
                  value={form.condition}
                  onValueChange={(value) => set('condition')(value as ListingCondition)}
                  disabled={submitting}
                >
                  <SelectTrigger
                    id="listing-condition"
                    aria-invalid={errors.condition ? true : undefined}
                    aria-describedby={errors.condition ? 'listing-condition-message' : undefined}
                  >
                    <SelectValue placeholder="Choose the condition" />
                  </SelectTrigger>
                  <SelectContent>
                    {CONDITIONS.map((condition) => (
                      <SelectItem key={condition} value={condition}>
                        {condition}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.condition && (
                  <FieldMessage id="listing-condition-message" error>
                    {errors.condition}
                  </FieldMessage>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Price (₹)" error={errors.price} id="listing-price">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={form.price}
                  onChange={onText('price')}
                  placeholder="e.g. 185000"
                  className="tabular-nums"
                  disabled={submitting}
                />
              </FormField>
              <FormField
                label="Location"
                error={errors.location}
                hint="City or area. Shown on the listing."
                id="listing-location"
              >
                <Input
                  value={form.location}
                  onChange={onText('location')}
                  maxLength={200}
                  autoComplete="address-level2"
                  placeholder="e.g. Koramangala, Bengaluru"
                  disabled={submitting}
                />
              </FormField>
            </div>

            <FormField
              label="Description"
              error={errors.description}
              hint="Condition details, service history, what is included, why you are selling."
              id="listing-description"
            >
              <Textarea
                rows={6}
                value={form.description}
                onChange={onText('description')}
                maxLength={5000}
                disabled={submitting}
              />
            </FormField>
          </div>
        </Card>

        {form.category === 'Motorcycle' && (
          <Card padding="lg">
            <CardHeader>
              <CardTitle>
                <h2>Motorcycle details</h2>
              </CardTitle>
              <CardDescription>Optional. Shown as a list on the listing.</CardDescription>
            </CardHeader>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Year" optional error={errors.year} id="listing-year">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1900}
                  max={THIS_YEAR + 1}
                  value={form.year}
                  onChange={onText('year')}
                  disabled={submitting}
                />
              </FormField>
              <FormField label="Odometer (km)" optional error={errors.mileageKm} id="listing-mileageKm">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={form.mileageKm}
                  onChange={onText('mileageKm')}
                  className="tabular-nums"
                  disabled={submitting}
                />
              </FormField>
              <FormField label="Make" optional id="listing-make">
                <Input
                  value={form.make}
                  onChange={onText('make')}
                  maxLength={60}
                  placeholder="e.g. Royal Enfield"
                  disabled={submitting}
                />
              </FormField>
              <FormField label="Model" optional id="listing-model">
                <Input
                  value={form.model}
                  onChange={onText('model')}
                  maxLength={60}
                  placeholder="e.g. Himalayan 411"
                  disabled={submitting}
                />
              </FormField>
            </div>
          </Card>
        )}

        <Card padding="lg">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="listing-allowBids" className="type-title-sm text-text-primary">
                Accept offers
              </Label>
              <p id="listing-allowBids-hint" className="type-body-dense text-text-secondary">
                Signed-in buyers can offer a price. You accept or decline each offer on the listing
                page.
              </p>
            </div>
            <Switch
              id="listing-allowBids"
              checked={form.allowBids}
              onCheckedChange={(checked) => set('allowBids')(checked)}
              aria-describedby="listing-allowBids-hint"
              disabled={submitting}
            />
          </div>
        </Card>

        {failure && (
          <ErrorState
            variant="panel"
            title={failureTitle}
            description={failureBody}
            error={failure.error}
          />
        )}

        <div className="flex flex-col-reverse gap-3 pb-8 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={submitting}
            onClick={() => router.push(publishState.draftId ? `/marketplace/${publishState.draftId}` : '/marketplace')}
          >
            {publishState.draftId ? 'Open the draft' : 'Cancel'}
          </Button>
          <Button type="submit" loading={submitting} loadingText={progressLabel(progress)}>
            {failure && publishState.draftId ? 'Try again' : 'Publish listing'}
          </Button>
        </div>
      </form>
    </div>
  )
}
