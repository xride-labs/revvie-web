'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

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
import { EmptyState, ErrorState, PageHeader } from '@/components/patterns'
import { BrandPage, BrandPageGate } from '@/components/brand/brand-page'
import { isBusinessOwner } from '@/components/brand/brand-access'
import { toastSuccess } from '@/components/brand/notify'
import type { BusinessProfile } from '@/entities/business/model'
import {
  ListingPhotosField,
  useListingPhotos,
} from '@/features/marketplace/listing-photos-field'
import { MAX_PHOTOS } from '@/features/marketplace/prepare-image'
import type { ListingCategory, ListingCondition } from '@/features/marketplace/schemas'
import { usePublishListing } from '@/features/marketplace/use-publish-listing'
import { useUploadListingImageMutation } from '@/features/media/api'
import { useLazyPlacesReverseQuery } from '@/features/places/api'
import { roundCoord, type PickedPlace } from '@/features/places/place'
import { PlacePicker } from '@/features/places/place-picker'

// The backend create validator takes these exact enums (validators/schemas.ts).
const CATEGORIES: ListingCategory[] = [
  'Motorcycle',
  'Gear',
  'Accessories',
  'Parts',
  'Other',
]
const CONDITIONS: ListingCondition[] = ['New', 'Like New', 'Good', 'Fair', 'Poor']

interface Values {
  title: string
  description: string
  price: string
  category: ListingCategory | ''
  condition: ListingCondition
}

type Errors = Partial<Record<keyof Values | 'location', string>>

function validate(v: Values, place: PickedPlace | null): Errors {
  const e: Errors = {}
  const t = v.title.trim()
  if (t.length < 3) e.title = 'Enter a title of at least 3 characters.'
  else if (t.length > 200) e.title = 'Keep the title under 200 characters.'
  const price = Number(v.price)
  if (!v.price.trim() || !Number.isFinite(price) || price <= 0)
    e.price = 'Enter a price above 0.'
  if (!place) e.location = 'Choose where the item is'
  if (!v.category) e.category = 'Choose a category.'
  if (v.description.length > 5000) e.description = 'Keep it under 5000 characters.'
  return e
}

/**
 * Creates a marketplace listing with its photos (draft, upload, publish). Listings belong to
 * the signed-in user's account; the brand marketplace page lists the owner's, so only the
 * owner can post from here.
 */
export default function CreateListingPage() {
  return (
    <BrandPageGate>
      {({ business, viewer }) =>
        isBusinessOwner(viewer) ? (
          <CreateListingForm key={business.id} business={business} />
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

/**
 * The item's place, starting at the shop's map pin when it has one. The city shows at once;
 * the locality is filled in when the lookup answers, unless the seller has chosen already.
 */
function useShopPlace({ latitude, longitude, city }: BusinessProfile) {
  const [{ place, chosen }, setState] = React.useState<{
    place: PickedPlace | null
    chosen: boolean
  }>(() => ({
    place:
      latitude != null && longitude != null && city
        ? { label: city, city, lat: roundCoord(latitude), lng: roundCoord(longitude) }
        : null,
    chosen: false,
  }))
  const [reverse] = useLazyPlacesReverseQuery()

  React.useEffect(() => {
    if (latitude == null || longitude == null) return
    void reverse({ lat: latitude, lng: longitude })
      .unwrap()
      .then((found) => {
        if (!found) return
        const shop = {
          ...found.place,
          lat: roundCoord(latitude),
          lng: roundCoord(longitude),
        }
        setState((now) => (now.chosen ? now : { place: shop, chosen: false }))
      })
      // The city, or an empty picker, is already on screen.
      .catch(() => undefined)
  }, [latitude, longitude, reverse])

  const choose = (next: PickedPlace | null) => setState({ place: next, chosen: true })
  return { place, choose, fromShop: !!place && !chosen }
}

function CreateListingForm({ business }: { business: BusinessProfile }) {
  const router = useRouter()
  const [uploadListingImage] = useUploadListingImageMutation()
  const { publish, submitting, progressLabel, draftId, uploadedPhotoIds, failure } =
    usePublishListing((listingId, file) =>
      uploadListingImage({ listingId, file }).unwrap(),
    )
  const { photos, add: addPhotos, remove: removePhoto } = useListingPhotos()
  const { place, choose, fromShop } = useShopPlace(business)
  const [values, setValues] = React.useState<Values>({
    title: '',
    description: '',
    price: '',
    category: '',
    condition: 'New',
  })
  const [errors, setErrors] = React.useState<Errors>({})

  const set = (patch: Partial<Values>) => {
    setValues((v) => ({ ...v, ...patch }))
    setErrors((e) => {
      const next = { ...e }
      for (const k of Object.keys(patch)) delete next[k as keyof Values]
      return next
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    const found = validate(values, place)
    setErrors(found)
    if (Object.keys(found).length > 0 || !place) {
      document.getElementById(`listing-${Object.keys(found)[0]}`)?.focus()
      return
    }
    const listingId = await publish(
      {
        title: values.title.trim(),
        ...(values.description.trim() ? { description: values.description.trim() } : {}),
        price: Number(values.price),
        category: values.category as ListingCategory,
        condition: values.condition,
        locationLabel: place.label,
        city: place.city ?? undefined,
        latitude: place.lat,
        longitude: place.lng,
        currency: 'INR',
        visibility: 'PUBLIC',
      },
      photos,
    )
    if (!listingId) return
    toastSuccess('Listing published')
    router.push('/brand/marketplace')
  }

  return (
    <BrandPage width="narrow">
      <PageHeader
        back={{ href: '/brand/marketplace', label: 'Marketplace' }}
        title="New listing"
      />
      <Card padding="lg">
        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
          aria-busy={submitting || undefined}
        >
          <FormField label="Title" error={errors.title} id="listing-title">
            <Input
              value={values.title}
              maxLength={200}
              disabled={submitting}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="Touring jacket, size L, CE level 2"
            />
          </FormField>
          <FormField label="Price (₹)" error={errors.price} id="listing-price">
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              step="1"
              value={values.price}
              disabled={submitting}
              onChange={(e) => set({ price: e.target.value })}
            />
          </FormField>
          <PlacePicker
            id="listing-location"
            label="Location"
            hint={
              fromShop
                ? "Your shop's area. Change it if the item is elsewhere."
                : undefined
            }
            value={place}
            disabled={submitting}
            error={errors.location}
            onChange={(next) => {
              choose(next)
              setErrors((prev) => ({ ...prev, location: undefined }))
            }}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-[7px]">
              <Label htmlFor="listing-category">Category</Label>
              <Select
                value={values.category || undefined}
                disabled={submitting}
                onValueChange={(v) => set({ category: v as ListingCategory })}
              >
                <SelectTrigger
                  id="listing-category"
                  className="w-full"
                  aria-invalid={errors.category ? true : undefined}
                  aria-describedby={
                    errors.category ? 'listing-category-message' : undefined
                  }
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
                disabled={submitting}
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
          <FormField
            label="Description"
            optional
            error={errors.description}
            id="listing-description"
          >
            <Textarea
              rows={4}
              value={values.description}
              disabled={submitting}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="Condition details, what's included, pickup or shipping"
            />
          </FormField>

          <div className="flex flex-col gap-[7px]">
            <p className="font-display text-sm font-semibold text-text-primary">Photos</p>
            <p id="listing-photos-hint" className="type-caption text-text-muted">
              Up to {MAX_PHOTOS}. The first one is the cover.
            </p>
            <ListingPhotosField
              photos={photos}
              uploadedIds={uploadedPhotoIds}
              disabled={submitting}
              describedBy="listing-photos-hint"
              onAdd={addPhotos}
              onRemove={removePhoto}
            />
          </div>

          {failure && <ErrorState variant="panel" {...failure} />}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={() =>
                router.push(draftId ? `/marketplace/${draftId}` : '/brand/marketplace')
              }
            >
              {draftId ? 'Open the draft' : 'Cancel'}
            </Button>
            <Button type="submit" loading={submitting} loadingText={progressLabel}>
              {failure && draftId ? 'Try again' : 'Publish listing'}
            </Button>
          </div>
        </form>
      </Card>
    </BrandPage>
  )
}
