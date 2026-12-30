'use client'

import * as React from 'react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Chip } from '@/components/ui/chip'
import { FieldMessage, FormField } from '@/components/ui/form-field'
import { ImageDropzone } from '@/components/ui/image-dropzone'
import { Input } from '@/components/ui/input'
import {
  BIKE_CHOICES,
  DISTANCES_KM,
  RIDING_STYLES,
  viewsFor,
} from '@/components/brand/campaign-audience'
import { AD_SLOTS } from '@/components/brand/campaign-status'
import { compressImageDataUrl } from '@/components/brand/compress-image'
import type { AdPlacementSlot } from '@/entities/business/model'

import {
  validateCampaignForm,
  type CampaignFormErrors,
  type CampaignFormValues,
} from '../_lib/campaign-form'

/**
 * Campaign fields shared by /brand/campaigns/create and the edit dialog. Validates with the
 * backend's limits before calling `onSubmit`; server errors are shown by the caller.
 */
export function CampaignForm({
  initialValues,
  submitLabel,
  submitting,
  onSubmit,
  onCancel,
  footerNote,
  hasPin,
}: {
  initialValues: CampaignFormValues
  /** The business has a map pin, which a distance limit is measured from. */
  hasPin: boolean
  submitLabel: string
  submitting: boolean
  onSubmit: (values: CampaignFormValues) => void | Promise<void>
  onCancel?: () => void
  footerNote?: React.ReactNode
}) {
  const [values, setValues] = React.useState(initialValues)
  const [errors, setErrors] = React.useState<CampaignFormErrors>({})
  const set = (patch: Partial<CampaignFormValues>) => {
    setValues((v) => ({ ...v, ...patch }))
    setErrors((e) => {
      const next = { ...e }
      for (const k of Object.keys(patch)) delete next[k as keyof CampaignFormValues]
      return next
    })
  }
  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
  const views = viewsFor(values.budgetRupees)
  const distances =
    values.radiusKm && !DISTANCES_KM.includes(values.radiusKm)
      ? [...DISTANCES_KM, values.radiusKm].sort((a, b) => a - b)
      : DISTANCES_KM
  const toggleSlot = (slot: AdPlacementSlot, on: boolean) =>
    set({
      slots: on ? [...values.slots, slot] : values.slots.filter((s) => s !== slot),
    })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const found = validateCampaignForm(values, { requireImage: !!initialValues.imageUrl })
    setErrors(found)
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0]
      document.getElementById(`campaign-${first}`)?.focus()
      return
    }
    void onSubmit(values)
  }

  const slotErrorId = 'campaign-slots-message'

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 type-headline text-text-primary">The ad</legend>
        <FormField label="Title" error={errors.title} hint="Riders see this on the ad.">
          <Input
            id="campaign-title"
            value={values.title}
            maxLength={120}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Monsoon riding gear sale"
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Button text" error={errors.ctaLabel}>
            <Input
              id="campaign-ctaLabel"
              value={values.ctaLabel}
              maxLength={40}
              onChange={(e) => set({ ctaLabel: e.target.value })}
              placeholder="Shop now"
            />
          </FormField>
          <FormField label="Button link" optional error={errors.ctaUrl}>
            <Input
              id="campaign-ctaUrl"
              type="url"
              inputMode="url"
              value={values.ctaUrl}
              onChange={(e) => set({ ctaUrl: e.target.value })}
              placeholder="https://"
            />
          </FormField>
        </div>
        <div className="flex flex-col gap-[5px]">
          <ImageDropzone
            value={values.imageUrl || null}
            aspectRatio="banner"
            maxSizeMB={8}
            label="Creative"
            description="A 3:1 banner. JPG, PNG or WebP up to 8 MB"
            onUpload={async (dataUrl) => {
              set({ imageUrl: await compressImageDataUrl(dataUrl, { maxEdge: 1800 }) })
            }}
            onRemove={() => set({ imageUrl: '' })}
          />
          {errors.imageUrl ? (
            <FieldMessage error>{errors.imageUrl}</FieldMessage>
          ) : (
            <FieldMessage>
              Resized to at most 1800 px wide.
              {!initialValues.imageUrl &&
                ' Without a picture, your business cover photo is used.'}
            </FieldMessage>
          )}
          {/* Focus target for the validation summary. */}
          <span id="campaign-imageUrl" tabIndex={-1} className="sr-only">
            Creative
          </span>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 type-headline text-text-primary">
          Schedule and budget
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Starts" error={errors.startsAt}>
            <Input
              id="campaign-startsAt"
              type="date"
              value={values.startsAt}
              onChange={(e) => set({ startsAt: e.target.value })}
            />
          </FormField>
          <FormField
            label="Ends"
            error={errors.endsAt}
            hint="Runs to the end of this day."
          >
            <Input
              id="campaign-endsAt"
              type="date"
              min={values.startsAt || undefined}
              value={values.endsAt}
              onChange={(e) => set({ endsAt: e.target.value })}
            />
          </FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Budget (₹)"
            optional
            error={errors.budgetRupees}
            hint={
              views > 0
                ? `About ${views.toLocaleString('en-IN')} views at ₹60 per 1,000. Nothing is charged yet.`
                : 'The ad stops when this is used up. Leave empty for no limit.'
            }
          >
            <Input
              id="campaign-budgetRupees"
              type="number"
              inputMode="decimal"
              min={0}
              step="1"
              value={values.budgetRupees}
              onChange={(e) => set({ budgetRupees: e.target.value })}
            />
          </FormField>
          <FormField
            label="Daily limit (₹)"
            optional
            error={errors.dailyRupees}
            hint="Spreads the budget out: the ad rests once a day's limit is used."
          >
            <Input
              id="campaign-dailyRupees"
              type="number"
              inputMode="decimal"
              min={1}
              step="1"
              value={values.dailyRupees}
              onChange={(e) => set({ dailyRupees: e.target.value })}
            />
          </FormField>
          <FormField
            label="Impression cap"
            optional
            error={errors.impressionCap}
            hint="Stop showing the ad after this many impressions."
          >
            <Input
              id="campaign-impressionCap"
              type="number"
              inputMode="numeric"
              min={1}
              step="1"
              value={values.impressionCap}
              onChange={(e) => set({ impressionCap: e.target.value })}
            />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 type-headline text-text-primary">Audience</legend>

        <div
          role="group"
          aria-labelledby="campaign-distance"
          className="flex flex-col gap-2"
        >
          <p id="campaign-distance" className="type-title-sm text-text-primary">
            Distance from your business
          </p>
          <div className="flex flex-wrap gap-2">
            <Chip
              selected={values.radiusKm === null}
              onClick={() => set({ radiusKm: null })}
            >
              Anywhere
            </Chip>
            {distances.map((km) => (
              <Chip
                key={km}
                selected={values.radiusKm === km}
                disabled={!hasPin}
                onClick={() => set({ radiusKm: km })}
              >
                {km} km
              </Chip>
            ))}
          </div>
          {!hasPin && (
            <p className="type-caption text-text-secondary">
              <Link href="/brand/settings" className="text-brand-primary-text underline">
                Set your map pin
              </Link>{' '}
              to limit the ad by distance.
            </p>
          )}
        </div>

        <div
          role="group"
          aria-labelledby="campaign-bikes"
          className="flex flex-col gap-2"
        >
          <p id="campaign-bikes" className="type-title-sm text-text-primary">
            Bikes
          </p>
          <div className="flex flex-wrap gap-2">
            {BIKE_CHOICES.map((bike) => (
              <Chip
                key={bike.id}
                selected={values.bikeTypes.includes(bike.id)}
                onClick={() => set({ bikeTypes: toggle(values.bikeTypes, bike.id) })}
              >
                {bike.label}
              </Chip>
            ))}
          </div>
          <p className="type-caption text-text-secondary">
            Only riders with one of these in their garage. None picked means any bike.
          </p>
        </div>

        <div
          role="group"
          aria-labelledby="campaign-styles"
          className="flex flex-col gap-2"
        >
          <p id="campaign-styles" className="type-title-sm text-text-primary">
            Riding styles
          </p>
          <div className="flex flex-wrap gap-2">
            {RIDING_STYLES.map((style) => (
              <Chip
                key={style.id}
                selected={values.styles.includes(style.id)}
                onClick={() => set({ styles: toggle(values.styles, style.id) })}
              >
                {style.label}
              </Chip>
            ))}
          </div>
          <p className="type-caption text-text-secondary">
            Shown first to riders who list these. Nobody is left out.
          </p>
        </div>
      </fieldset>

      <fieldset aria-describedby={errors.slots ? slotErrorId : undefined}>
        <legend className="mb-1 type-headline text-text-primary">Placements</legend>
        <p className="mb-3 type-caption text-text-secondary">
          Where riders will see the ad in the app.
        </p>
        <div className="flex flex-col divide-y divide-hairline rounded-lg border border-border">
          {AD_SLOTS.map((slot, i) => {
            const id = i === 0 ? 'campaign-slots' : `campaign-slot-${slot.value}`
            const checked = values.slots.includes(slot.value)
            return (
              <label
                key={slot.value}
                htmlFor={id}
                className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3 hover:bg-elevated"
              >
                <Checkbox
                  id={id}
                  checked={checked}
                  onCheckedChange={(v) => toggleSlot(slot.value, v === true)}
                />
                <span className="flex flex-col">
                  <span className="type-title-sm text-text-primary">{slot.label}</span>
                  <span className="type-caption text-text-secondary">
                    {slot.description}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
        {errors.slots && (
          <FieldMessage id={slotErrorId} error className="mt-[5px]">
            {errors.slots}
          </FieldMessage>
        )}
      </fieldset>

      <div className="flex flex-col gap-3">
        {footerNote && <p className="type-caption text-text-secondary">{footerNote}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {onCancel && (
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </Button>
          )}
          <Button type="submit" loading={submitting}>
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  )
}
