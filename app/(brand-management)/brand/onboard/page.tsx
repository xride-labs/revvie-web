'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, ArrowRightIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { FieldMessage, FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Logo, SceneArt } from '@/components/patterns'
import { canEnterBrandPortal } from '@/components/brand/brand-access'
import {
  BUSINESS_CATEGORY_OPTIONS,
  MAX_BUSINESS_CATEGORIES,
} from '@/components/brand/business-categories'
import { LegalFields } from '@/components/brand/legal-fields'
import { toastFailure } from '@/components/brand/notify'
import { useBusinessContext } from '@/contexts/business-context'
import { useCreateBusinessMutation, useUpdateBusinessMutation } from '@/features/business/api'
import type { BusinessPlace } from '@/features/business/geo'
import {
  legalPayload,
  legalValues,
  validateLegal,
  type LegalValues,
} from '@/features/business/legal'
import type { BusinessLegal } from '@/features/business/schemas'
import { isWebsite } from '@/features/business/website'
import type { BusinessCategory } from '@/entities/business/model'

import { LocationSearch } from '../settings/_components/location-search'

type Step = 'type' | 'info' | 'contact' | 'legal' | 'done'
const STEPS: { id: Exclude<Step, 'done'>; label: string }[] = [
  { id: 'type', label: 'Kind of business' },
  { id: 'info', label: 'About you' },
  { id: 'contact', label: 'Location and contact' },
  { id: 'legal', label: 'Seller details' },
]

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Values extends LegalValues {
  categories: BusinessCategory[]
  displayName: string
  tagline: string
  description: string
  email: string
  phone: string
  websiteUrl: string
  addressLine1: string
  city: string
  region: string
  country: string
  latitude: number | null
  longitude: number | null
}

type Errors = Partial<Record<keyof Values, string>>

/**
 * Brand onboarding: `POST /business` (categories, name, tagline) then `PATCH /business/:id`
 * with the map pin, the seller details, the rest and `onboardingCompleted`. If the PATCH fails the created id is kept, so a
 * retry does not create a second business. Rendered without the portal chrome.
 */
export default function BrandOnboardPage() {
  const router = useRouter()
  const { reload, selectBusiness, businesses } = useBusinessContext()
  const [createBusiness, { isLoading: creating }] = useCreateBusinessMutation()
  const [updateBusiness, { isLoading: updating }] = useUpdateBusinessMutation()
  const [step, setStep] = useState<Step>('type')
  // A setup left half way (the business was created, the rest was not saved) is picked up
  // again, so finishing it does not leave a second, empty business behind. The portal shell
  // renders this page only once the list of businesses has loaded.
  const [draft] = useState(() =>
    businesses.find((b) => b.viewerRole === 'OWNER' && !b.onboardingCompleted),
  )
  const categoriesLocked = draft?.verification === 'APPROVED'
  const [createdId, setCreatedId] = useState<string | null>(draft?.id ?? null)
  const [errors, setErrors] = useState<Errors>({})
  // The whole of `finish`, the list reload included: the two mutation flags end before it.
  const [saving, setSaving] = useState(false)
  const busy = saving || creating || updating
  const [values, setValues] = useState<Values>(() => ({
    categories: [...(draft?.categories ?? [])],
    displayName: draft?.displayName ?? '',
    tagline: draft?.tagline ?? '',
    description: draft?.description ?? '',
    email: draft?.email ?? '',
    phone: draft?.phone ?? '',
    websiteUrl: draft?.websiteUrl ?? '',
    addressLine1: draft?.addressLine1 ?? '',
    city: draft?.city ?? '',
    region: draft?.region ?? '',
    country: draft?.country ?? 'India',
    latitude: draft?.latitude ?? null,
    longitude: draft?.longitude ?? null,
    ...legalValues(draft as BusinessLegal | undefined),
  }))
  const stepIndex = STEPS.findIndex((s) => s.id === step)

  // Make the new business the active one once the refreshed list contains it.
  const selectedRef = useRef(false)
  useEffect(() => {
    if (step !== 'done' || !createdId || selectedRef.current) return
    if (businesses.some((b) => b.id === createdId)) {
      selectedRef.current = true
      selectBusiness(createdId)
    }
  }, [step, createdId, businesses, selectBusiness])
  const isService = values.categories.some((c) => c === 'MECHANIC' || c === 'SERVICE_STORE')

  const set = (patch: Partial<Values>) => {
    setValues((v) => ({ ...v, ...patch }))
    setErrors((e) => {
      const next = { ...e }
      for (const k of Object.keys(patch)) delete next[k as keyof Values]
      // "Enter your GSTIN or Udyam number" sits under the GSTIN, but either one answers it.
      if (patch.udyamNumber) delete next.gstin
      return next
    })
  }

  const focusFirst = (found: Errors) => {
    const first = Object.keys(found)[0]
    if (!first) return
    // The pin has no input of its own: it is set from the address search.
    const id = first === 'latitude' ? 'location-search' : `onboard-${first}`
    document.getElementById(id)?.focus()
  }

  const pickPlace = (p: BusinessPlace) =>
    set({
      addressLine1: p.addressLine1 ?? values.addressLine1,
      city: p.city ?? values.city,
      region: p.region ?? values.region,
      country: p.country ?? values.country,
      latitude: p.latitude,
      longitude: p.longitude,
    })

  const next = () => {
    const found: Errors = {}
    if (step === 'type' && values.categories.length === 0)
      found.categories = 'Pick at least one.'
    if (step === 'info') {
      const n = values.displayName.trim()
      if (n.length < 2) found.displayName = 'Enter a name of at least 2 characters.'
      else if (n.length > 100) found.displayName = 'Keep the name under 100 characters.'
      if (values.tagline.length > 200) found.tagline = 'Keep the tagline under 200 characters.'
    }
    if (step === 'contact') {
      if (values.latitude === null)
        found.latitude = 'Set your map pin: search for the address or use your location.'
      if (values.email.trim() && !EMAIL.test(values.email.trim()))
        found.email = 'Enter a valid email address.'
      if (values.websiteUrl.trim() && !isWebsite(values.websiteUrl))
        found.websiteUrl = 'Enter a valid web address.'
    }
    setErrors(found)
    if (Object.keys(found).length) return focusFirst(found)
    setStep(STEPS[stepIndex + 1].id)
  }

  const finish = async () => {
    const found: Errors = validateLegal(values, { required: true })
    setErrors(found)
    if (Object.keys(found).length) return focusFirst(found)

    const opt = (s: string) => s.trim() || null
    let id = createdId
    setSaving(true)
    try {
      if (!id) {
        const created = await createBusiness({
          categories: values.categories,
          displayName: values.displayName.trim(),
          ...(values.tagline.trim() ? { tagline: values.tagline.trim() } : {}),
        }).unwrap()
        id = created.id
        setCreatedId(id)
      }
      await updateBusiness({
        id,
        data: {
          // Sent again: they may have changed since the business was first created.
          displayName: values.displayName.trim(),
          tagline: opt(values.tagline),
          ...(categoriesLocked ? {} : { categories: values.categories }),
          description: opt(values.description),
          email: opt(values.email),
          phone: opt(values.phone),
          websiteUrl: opt(values.websiteUrl),
          addressLine1: opt(values.addressLine1),
          city: opt(values.city),
          region: opt(values.region),
          country: opt(values.country),
          latitude: values.latitude,
          longitude: values.longitude,
          ...legalPayload(values),
          onboardingCompleted: true,
        },
      }).unwrap()
      await reload()
      setStep('done')
    } catch (err) {
      toastFailure(id ? 'finish setting up' : 'create your business', err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-text-primary">
      <header className="flex h-16 items-center justify-between border-b border-border px-4 md:px-6">
        <Logo href={canEnterBrandPortal(businesses) ? '/brand/dashboard' : '/'} caption="Brand portal" />
        {step !== 'done' && (
          <p className="type-caption text-text-secondary" aria-live="polite">
            Step {stepIndex + 1} of {STEPS.length}: {STEPS[stepIndex].label}
          </p>
        )}
      </header>

      <main id="main" className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-8 md:py-12">
        {step !== 'done' && (
          <div
            className="mb-8 h-1 overflow-hidden rounded-full bg-elevated"
            role="progressbar"
            aria-label="Setup progress"
            aria-valuemin={1}
            aria-valuemax={STEPS.length}
            aria-valuenow={stepIndex + 1}
          >
            <div
              className="h-full rounded-full bg-brand-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
              style={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%` }}
            />
          </div>
        )}

        {step === 'type' && (
          <section aria-labelledby="step-title" className="flex flex-col gap-6">
            <div className="flex flex-col gap-1.5">
              <h1 id="step-title" className="type-display-lg">
                What kind of business is it?
              </h1>
              <p className="type-body text-text-secondary">
                {categoriesLocked
                  ? 'Your business is verified, so its kind stays as it is.'
                  : `Pick up to ${MAX_BUSINESS_CATEGORIES}. The first one shapes your portal menu. You can change this until your business is verified.`}
              </p>
            </div>
            <fieldset aria-describedby={errors.categories ? 'onboard-categories-message' : undefined}>
              <legend className="sr-only">Kind of business</legend>
              <Card padding="none">
                <div className="divide-y divide-hairline">
                  {BUSINESS_CATEGORY_OPTIONS.map((c, i) => {
                    const id = i === 0 ? 'onboard-categories' : `onboard-cat-${c.value}`
                    const checked = values.categories.includes(c.value)
                    const full = !checked && values.categories.length >= MAX_BUSINESS_CATEGORIES
                    return (
                      <label
                        key={c.value}
                        htmlFor={id}
                        className="flex min-h-16 cursor-pointer items-center gap-3 px-4 py-3 hover:bg-elevated has-disabled:cursor-not-allowed has-disabled:opacity-60"
                      >
                        <Checkbox
                          id={id}
                          checked={checked}
                          disabled={full || categoriesLocked}
                          onCheckedChange={(v) =>
                            set({
                              categories:
                                v === true
                                  ? [...values.categories, c.value]
                                  : values.categories.filter((x) => x !== c.value),
                            })
                          }
                        />
                        <span className="flex flex-col">
                          <span className="type-title-sm text-text-primary">{c.label}</span>
                          <span className="type-caption text-text-secondary">{c.description}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
              </Card>
              {errors.categories && (
                <FieldMessage id="onboard-categories-message" error className="mt-2">
                  {errors.categories}
                </FieldMessage>
              )}
            </fieldset>
          </section>
        )}

        {step === 'info' && (
          <section aria-labelledby="step-title" className="flex flex-col gap-6">
            <div className="flex flex-col gap-1.5">
              <h1 id="step-title" className="type-display-lg">
                Tell riders who you are
              </h1>
              <p className="type-body text-text-secondary">
                This is how your business appears on Revvie.
              </p>
            </div>
            <Card padding="lg" className="gap-4">
              <FormField
                label={isService ? 'Workshop or business name' : 'Brand or business name'}
                error={errors.displayName}
              >
                <Input
                  id="onboard-displayName"
                  autoFocus
                  value={values.displayName}
                  maxLength={100}
                  onChange={(e) => set({ displayName: e.target.value })}
                />
              </FormField>
              <FormField label="Tagline" optional error={errors.tagline}>
                <Input
                  id="onboard-tagline"
                  value={values.tagline}
                  maxLength={200}
                  onChange={(e) => set({ tagline: e.target.value })}
                  placeholder={isService ? 'Service and repairs for touring bikes' : 'Gear for long days in the saddle'}
                />
              </FormField>
              <FormField
                label="Description"
                optional
                hint="You need one before you can submit for verification."
              >
                <Textarea
                  id="onboard-description"
                  rows={5}
                  value={values.description}
                  maxLength={5000}
                  onChange={(e) => set({ description: e.target.value })}
                  placeholder={
                    isService
                      ? 'What you work on, the bikes you know best, how long you have been at it'
                      : 'What you make or sell and who it is for'
                  }
                />
              </FormField>
            </Card>
          </section>
        )}

        {step === 'contact' && (
          <section aria-labelledby="step-title" className="flex flex-col gap-6">
            <div className="flex flex-col gap-1.5">
              <h1 id="step-title" className="type-display-lg">
                Where can riders find you?
              </h1>
              <p className="type-body text-text-secondary">
                Pin your shop, workshop or office. A phone number or email is needed for
                verification.
              </p>
            </div>
            <Card padding="lg" className="gap-4">
              <LocationSearch onPick={pickPlace} />
              {errors.latitude ? (
                <FieldMessage error>{errors.latitude}</FieldMessage>
              ) : (
                values.latitude !== null &&
                values.longitude !== null && (
                  <p className="type-caption tabular-nums text-text-secondary" role="status">
                    Map pin set: {values.latitude.toFixed(5)}, {values.longitude.toFixed(5)}
                  </p>
                )
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Address" optional>
                  <Input
                    id="onboard-addressLine1"
                    maxLength={200}
                    value={values.addressLine1}
                    onChange={(e) => set({ addressLine1: e.target.value })}
                  />
                </FormField>
                <FormField label="City" optional>
                  <Input
                    id="onboard-city"
                    maxLength={100}
                    value={values.city}
                    onChange={(e) => set({ city: e.target.value })}
                  />
                </FormField>
                <FormField label="Email" optional error={errors.email}>
                  <Input
                    id="onboard-email"
                    type="email"
                    value={values.email}
                    onChange={(e) => set({ email: e.target.value })}
                  />
                </FormField>
                <FormField label="Phone" optional>
                  <Input
                    id="onboard-phone"
                    type="tel"
                    maxLength={40}
                    value={values.phone}
                    onChange={(e) => set({ phone: e.target.value })}
                  />
                </FormField>
              </div>
              <FormField label="Website" optional error={errors.websiteUrl}>
                <Input
                  id="onboard-websiteUrl"
                  inputMode="url"
                  value={values.websiteUrl}
                  onChange={(e) => set({ websiteUrl: e.target.value })}
                  placeholder="yourbrand.in"
                />
              </FormField>
            </Card>
          </section>
        )}

        {step === 'legal' && (
          <section aria-labelledby="step-title" className="flex flex-col gap-6">
            <div className="flex flex-col gap-1.5">
              <h1 id="step-title" className="type-display-lg">
                Who is the seller?
              </h1>
              <p className="type-body text-text-secondary">
                E-commerce rules in India require these. Buyers can see them.
              </p>
            </div>
            <Card padding="lg" className="gap-4">
              <LegalFields idPrefix="onboard" values={values} errors={errors} onChange={set} />
            </Card>
          </section>
        )}

        {step === 'done' && (
          <section
            aria-labelledby="done-title"
            className="flex flex-1 flex-col items-center justify-center gap-4 py-8 text-center"
          >
            <SceneArt name="party" size={128} motion="pop" />
            <h1 id="done-title" className="type-display-lg">
              {values.displayName.trim()} is set up
            </h1>
            <p className="max-w-md type-body text-text-secondary">
              Riders can find you in discovery once the Revvie team has verified your business.
              Add your products or services, then submit for review from Settings.
            </p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <Button onClick={() => router.push('/brand/dashboard')}>Go to dashboard</Button>
              <Button asChild variant="secondary">
                <Link href="/brand/settings#verification">Verification</Link>
              </Button>
            </div>
          </section>
        )}

        {step !== 'done' && (
          <div className="mt-8 flex items-center justify-between gap-3">
            {stepIndex > 0 ? (
              <Button
                variant="ghost"
                className="text-text-secondary"
                onClick={() => setStep(STEPS[stepIndex - 1].id)}
                disabled={busy}
              >
                <ArrowLeftIcon size={18} aria-hidden />
                Back
              </Button>
            ) : (
              <span />
            )}
            {step === 'legal' ? (
              <Button onClick={finish} loading={busy} loadingText="Setting up">
                Finish setup
              </Button>
            ) : (
              <Button onClick={next}>
                Continue
                <ArrowRightIcon size={18} aria-hidden />
              </Button>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
