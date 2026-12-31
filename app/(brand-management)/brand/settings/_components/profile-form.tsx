'use client'

import { useState } from 'react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { FieldMessage, FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { SectionHeader } from '@/components/patterns'
import {
  BUSINESS_CATEGORY_OPTIONS,
  MAX_BUSINESS_CATEGORIES,
} from '@/components/brand/business-categories'
import { LegalFields } from '@/components/brand/legal-fields'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import { useUpdateBusinessMutation } from '@/features/business/api'
import type { BusinessCategory, BusinessProfile } from '@/entities/business/model'
import type { BusinessPlace } from '@/features/business/geo'
import {
  legalPayload,
  legalValues,
  validateLegal,
  type LegalValues,
} from '@/features/business/legal'
import type { BusinessLegal } from '@/features/business/schemas'
import { isWebsite } from '@/features/business/website'

import { LocationSearch } from './location-search'

interface ProfileValues extends LegalValues {
  displayName: string
  tagline: string
  description: string
  categories: BusinessCategory[]
  email: string
  phone: string
  websiteUrl: string
  addressLine1: string
  addressLine2: string
  city: string
  region: string
  country: string
  latitude: number | null
  longitude: number | null
}

type Errors = Partial<Record<keyof ProfileValues, string>>

function fromBusiness(b: BusinessProfile & BusinessLegal): ProfileValues {
  return {
    ...legalValues(b),
    displayName: b.displayName ?? '',
    tagline: b.tagline ?? '',
    description: b.description ?? '',
    categories: [...(b.categories ?? [])],
    email: b.email ?? '',
    phone: b.phone ?? '',
    websiteUrl: b.websiteUrl ?? '',
    addressLine1: b.addressLine1 ?? '',
    addressLine2: b.addressLine2 ?? '',
    city: b.city ?? '',
    region: b.region ?? '',
    country: b.country ?? '',
    latitude: b.latitude ?? null,
    longitude: b.longitude ?? null,
  }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Limits from the backend `updateBusinessSchema` (business.routes.ts). */
function validate(v: ProfileValues): Errors {
  const e: Errors = {}
  const name = v.displayName.trim()
  if (name.length < 2) e.displayName = 'Enter a name of at least 2 characters.'
  else if (name.length > 100) e.displayName = 'Keep the name under 100 characters.'
  if (v.tagline.length > 200) e.tagline = 'Keep the tagline under 200 characters.'
  if (v.description.length > 5000) e.description = 'Keep it under 5000 characters.'
  if (v.categories.length === 0) e.categories = 'Pick at least one.'
  if (v.email.trim() && !EMAIL.test(v.email.trim())) e.email = 'Enter a valid email address.'
  if (v.phone.length > 40) e.phone = 'Keep it under 40 characters.'
  if (v.websiteUrl.trim() && !isWebsite(v.websiteUrl))
    e.websiteUrl = 'Enter a valid web address.'
  // Last, because the first key gets the focus and seller details end the form.
  return { ...e, ...validateLegal(v) }
}

export function ProfileForm({ business }: { business: BusinessProfile & BusinessLegal }) {
  const [update, { isLoading: saving }] = useUpdateBusinessMutation()
  const [values, setValues] = useState(() => fromBusiness(business))
  const [errors, setErrors] = useState<Errors>({})
  const categoriesLocked = business.verification === 'APPROVED'

  const set = (patch: Partial<ProfileValues>) => {
    setValues((v) => ({ ...v, ...patch }))
    setErrors((e) => {
      const next = { ...e }
      for (const k of Object.keys(patch)) delete next[k as keyof ProfileValues]
      return next
    })
  }

  const toggleCategory = (c: BusinessCategory, on: boolean) =>
    set({
      categories: on
        ? [...values.categories, c].slice(0, MAX_BUSINESS_CATEGORIES)
        : values.categories.filter((x) => x !== c),
    })

  const pickPlace = (p: BusinessPlace) =>
    set({
      addressLine1: p.addressLine1 ?? values.addressLine1,
      city: p.city ?? values.city,
      region: p.region ?? values.region,
      country: p.country ?? values.country,
      latitude: p.latitude,
      longitude: p.longitude,
    })

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      document.getElementById(`profile-${Object.keys(found)[0]}`)?.focus()
      return
    }
    const opt = (s: string) => s.trim() || null
    try {
      await update({
        id: business.id,
        data: {
          displayName: values.displayName.trim(),
          tagline: opt(values.tagline),
          description: opt(values.description),
          ...(categoriesLocked ? {} : { categories: values.categories }),
          email: opt(values.email),
          phone: opt(values.phone),
          websiteUrl: opt(values.websiteUrl),
          addressLine1: opt(values.addressLine1),
          addressLine2: opt(values.addressLine2),
          city: opt(values.city),
          region: opt(values.region),
          country: opt(values.country),
          latitude: values.latitude,
          longitude: values.longitude,
          ...legalPayload(values),
        },
      }).unwrap()
      toastSuccess('Profile saved')
    } catch (err) {
      toastFailure('save the profile', err)
    }
  }

  return (
    <form noValidate onSubmit={save} className="flex flex-col gap-8">
      <section aria-labelledby="profile-heading">
        <SectionHeader id="profile-heading" title="Business profile" />
        <Card padding="lg" className="gap-4">
          <FormField label="Business name" error={errors.displayName}>
            <Input
              id="profile-displayName"
              value={values.displayName}
              maxLength={100}
              onChange={(e) => set({ displayName: e.target.value })}
            />
          </FormField>
          <FormField label="Tagline" optional error={errors.tagline}>
            <Input
              id="profile-tagline"
              value={values.tagline}
              maxLength={200}
              onChange={(e) => set({ tagline: e.target.value })}
            />
          </FormField>
          <FormField
            label="Description"
            error={errors.description}
            hint="Needed before you can submit for verification."
          >
            <Textarea
              id="profile-description"
              rows={5}
              value={values.description}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="What you make or do, and for which riders"
            />
          </FormField>
          <fieldset
            className="flex flex-col gap-2"
            aria-describedby={errors.categories ? 'profile-categories-message' : 'profile-categories-hint'}
          >
            <legend className="mb-1 font-display text-xs font-semibold tracking-[0.4px] text-text-secondary">
              What kind of business
            </legend>
            <div className="grid gap-x-4 sm:grid-cols-2">
              {BUSINESS_CATEGORY_OPTIONS.map((c, i) => {
                const id = i === 0 ? 'profile-categories' : `profile-cat-${c.value}`
                const checked = values.categories.includes(c.value)
                return (
                  <label
                    key={c.value}
                    htmlFor={id}
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xs px-1 py-1.5 has-disabled:cursor-not-allowed has-disabled:opacity-60"
                  >
                    <Checkbox
                      id={id}
                      checked={checked}
                      disabled={
                        categoriesLocked ||
                        (!checked && values.categories.length >= MAX_BUSINESS_CATEGORIES)
                      }
                      onCheckedChange={(v) => toggleCategory(c.value, v === true)}
                    />
                    <span className="type-body-dense text-text-primary">{c.label}</span>
                  </label>
                )
              })}
            </div>
            {errors.categories ? (
              <FieldMessage id="profile-categories-message" error>
                {errors.categories}
              </FieldMessage>
            ) : (
              <FieldMessage id="profile-categories-hint">
                {categoriesLocked ? (
                  <>
                    Verified businesses cannot change their category.{' '}
                    <Link href="/brand/onboard" className="text-brand-primary-text underline">
                      Set up a new business
                    </Link>{' '}
                    instead.
                  </>
                ) : (
                  `Up to ${MAX_BUSINESS_CATEGORIES}. The first one decides the order of your menu.`
                )}
              </FieldMessage>
            )}
          </fieldset>
        </Card>
      </section>

      <section aria-labelledby="contact-heading">
        <SectionHeader
          id="contact-heading"
          title="Contact"
          description="Riders see these on your business page. A phone or email is needed for verification."
        />
        <Card padding="lg" className="gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Email" optional error={errors.email}>
              <Input
                id="profile-email"
                type="email"
                value={values.email}
                onChange={(e) => set({ email: e.target.value })}
              />
            </FormField>
            <FormField label="Phone" optional error={errors.phone}>
              <Input
                id="profile-phone"
                type="tel"
                value={values.phone}
                maxLength={40}
                onChange={(e) => set({ phone: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Website" optional error={errors.websiteUrl}>
            <Input
              id="profile-websiteUrl"
              inputMode="url"
              value={values.websiteUrl}
              onChange={(e) => set({ websiteUrl: e.target.value })}
              placeholder="yourbrand.in"
            />
          </FormField>
        </Card>
      </section>

      <section aria-labelledby="location-heading">
        <SectionHeader
          id="location-heading"
          title="Location"
          description="Lets riders find a shop or workshop near them. Leave it empty if you sell online only."
        />
        <Card padding="lg" className="gap-4">
          <LocationSearch onPick={pickPlace} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Address line 1" optional>
              <Input
                id="profile-addressLine1"
                value={values.addressLine1}
                maxLength={200}
                onChange={(e) => set({ addressLine1: e.target.value })}
              />
            </FormField>
            <FormField label="Address line 2" optional>
              <Input
                id="profile-addressLine2"
                value={values.addressLine2}
                maxLength={200}
                onChange={(e) => set({ addressLine2: e.target.value })}
              />
            </FormField>
            <FormField label="City" optional>
              <Input
                id="profile-city"
                value={values.city}
                maxLength={100}
                onChange={(e) => set({ city: e.target.value })}
              />
            </FormField>
            <FormField label="State" optional>
              <Input
                id="profile-region"
                value={values.region}
                maxLength={100}
                onChange={(e) => set({ region: e.target.value })}
              />
            </FormField>
            <FormField label="Country" optional>
              <Input
                id="profile-country"
                value={values.country}
                maxLength={100}
                onChange={(e) => set({ country: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 type-caption text-text-secondary">
            {values.latitude !== null && values.longitude !== null ? (
              <>
                <span className="tabular-nums">
                  Map pin: {values.latitude.toFixed(5)}, {values.longitude.toFixed(5)}
                </span>
                <Button
                  type="button"
                  variant="link"
                  size="xs"
                  className="h-auto min-h-11 px-0"
                  onClick={() => set({ latitude: null, longitude: null })}
                >
                  Remove pin
                </Button>
              </>
            ) : (
              <span>No map pin. Search above or use your location to set one.</span>
            )}
          </div>
        </Card>
      </section>

      <section aria-labelledby="seller-heading">
        <SectionHeader
          id="seller-heading"
          title="Seller details"
          description="E-commerce rules in India require these. Buyers can see them."
        />
        <Card padding="lg" className="gap-4">
          <LegalFields idPrefix="profile" values={values} errors={errors} onChange={set} />
        </Card>
      </section>

      <div className="sticky bottom-0 z-10 -mx-4 flex justify-end border-t border-border bg-canvas px-4 py-3 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
        <Button type="submit" loading={saving}>
          Save profile
        </Button>
      </div>
    </form>
  )
}
