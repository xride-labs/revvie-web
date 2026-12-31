'use client'

import * as React from 'react'
import Link from 'next/link'
import { PlusIcon, TrashIcon } from '@phosphor-icons/react'

import { SectionHeader } from '@/components/patterns'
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
import {
  DEFAULT_FREE_CAPACITY,
  EVENT_CATEGORIES,
  MAX_TIERS,
  emptyTier,
  eventListingLabel,
  formatRupees,
  type EventDraft,
  type EventDraftErrors,
  type TierDraft,
} from '@/features/events/event-draft'
import type { TicketTier } from '@/features/events/schemas'
import { PlaceField } from '@/features/route-places/place-field'

import { ChoiceGroup } from '@/features/form-controls/choice-group'

export interface HostClubOption {
  id: string
  name: string
}

/**
 * Create / edit form body. The page owns submit; this renders the fields for `draft`.
 * In edit mode the club and ticket types are read-only (the backend does not change them).
 */
export function EventForm({
  mode,
  draft,
  onChange,
  errors,
  clubs,
  existingTiers,
  submitting,
  submitLabel,
  cancelHref,
  onSubmit,
}: {
  mode: 'create' | 'edit'
  draft: EventDraft
  onChange: (next: EventDraft) => void
  errors: EventDraftErrors
  clubs: HostClubOption[]
  existingTiers?: TicketTier[]
  submitting: boolean
  submitLabel: string
  cancelHref: string
  onSubmit: (e: React.FormEvent) => void
}) {
  const set = <K extends keyof EventDraft>(key: K, value: EventDraft[K]) =>
    onChange({ ...draft, [key]: value })
  const setTier = (index: number, patch: Partial<TierDraft>) =>
    set(
      'tiers',
      draft.tiers.map((t, i) => (i === index ? { ...t, ...patch } : t)),
    )
  const hostClubName = clubs.find((c) => c.id === draft.clubId)?.name
  // A new personal event has no audience but the public: hidden, nobody else could book it.
  // Editing keeps the choice, to take an event off the public page without cancelling it.
  const canChooseListing = !!draft.clubId || mode === 'edit'

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-8">
      <section aria-labelledby="event-basics">
        <SectionHeader id="event-basics" title="The basics" />
        <Card padding="lg" className="gap-5">
          <FormField label="Event name" error={errors.title}>
            <Input
              value={draft.title}
              maxLength={120}
              placeholder="Sunday breakfast run"
              onChange={(e) => set('title', e.target.value)}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-[7px]">
              <Label htmlFor="event-category">Type</Label>
              <Select value={draft.category} onValueChange={(v) => set('category', v)}>
                <SelectTrigger id="event-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-[7px]">
              <Label htmlFor="event-host">Hosted by</Label>
              {mode === 'edit' ? (
                <p
                  id="event-host"
                  className="flex min-h-12 items-center type-body-dense text-text-primary"
                >
                  {draft.clubId ? (hostClubName ?? 'Your club') : 'You'}
                </p>
              ) : (
                <Select
                  value={draft.clubId || 'me'}
                  onValueChange={(v) =>
                    onChange(
                      v === 'me'
                        ? { ...draft, clubId: '', listing: 'listed' }
                        : { ...draft, clubId: v },
                    )
                  }
                >
                  <SelectTrigger id="event-host" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="me">You</SelectItem>
                    {clubs.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {mode === 'create' && (
                <FieldMessage>
                  Only clubs where you are an officer or above are listed.
                </FieldMessage>
              )}
            </div>
          </div>
          <FormField
            label="Description"
            optional
            hint="Schedule, what to bring, who it is for."
          >
            <Textarea
              rows={5}
              maxLength={3000}
              value={draft.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </FormField>
        </Card>
      </section>

      <section aria-labelledby="event-when">
        <SectionHeader id="event-when" title="When and where" />
        <Card padding="lg" className="gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Starts" error={errors.startsAt}>
              <Input
                type="datetime-local"
                value={draft.startsAt}
                onChange={(e) => set('startsAt', e.target.value)}
              />
            </FormField>
            <FormField label="Ends" optional error={errors.endsAt}>
              <Input
                type="datetime-local"
                value={draft.endsAt}
                min={draft.startsAt || undefined}
                onChange={(e) => set('endsAt', e.target.value)}
              />
            </FormField>
          </div>
          <PlaceField
            label="Venue"
            optional
            value={draft.venue}
            onChange={(v) =>
              onChange({ ...draft, venue: v, venueText: v ? '' : draft.venueText })
            }
            placeholder="Search for the venue or meeting point"
            hint={
              !draft.venue && draft.venueText
                ? `Currently "${draft.venueText}". Search to pin it on the map.`
                : undefined
            }
          />
        </Card>
      </section>

      <section aria-labelledby="event-page">
        <SectionHeader id="event-page" title="Event page" />
        <Card padding="lg" className="gap-5">
          <div className="flex flex-col gap-[7px]">
            <Label id="event-listing-label">Who can find it</Label>
            {canChooseListing && (
              <ChoiceGroup
                name="event-listing"
                labelledBy="event-listing-label"
                value={draft.listing}
                onChange={(v) => set('listing', v)}
                options={[
                  { value: 'listed', label: 'Listed publicly' },
                  {
                    value: 'unlisted',
                    label: eventListingLabel(draft.clubId ? 'CLUB_ONLY' : 'PRIVATE'),
                  },
                ]}
              />
            )}
            <FieldMessage>
              {!canChooseListing || draft.listing === 'listed'
                ? 'Shown on the public events page, so anyone can find it and book.'
                : draft.clubId
                  ? `Only members of ${hostClubName ?? 'the club'} can see and book it.`
                  : 'Only you and riders who already have a pass or RSVP can see it. Nobody else can open or book it.'}
            </FieldMessage>
          </div>
          <FormField
            label="Banner image link"
            optional
            error={errors.bannerImage}
            hint="A wide photo hosted online (https://…). Uploading from your computer is not available for events yet."
          >
            <Input
              type="url"
              inputMode="url"
              value={draft.bannerImage}
              placeholder="https://"
              onChange={(e) => set('bannerImage', e.target.value)}
            />
          </FormField>
          {draft.bannerImage.trim() && !errors.bannerImage && (
            <img
              src={draft.bannerImage.trim()}
              alt="Banner preview"
              className="aspect-[3/1] w-full rounded-lg bg-elevated object-cover"
            />
          )}
          <FormField
            label="External ticket or info link"
            optional
            error={errors.ticketUrl}
            hint="Only if tickets or details also live on another site."
          >
            <Input
              type="url"
              inputMode="url"
              value={draft.ticketUrl}
              placeholder="https://"
              onChange={(e) => set('ticketUrl', e.target.value)}
            />
          </FormField>
        </Card>
      </section>

      <section aria-labelledby="event-tickets">
        <SectionHeader
          id="event-tickets"
          title="Tickets"
          description="Riders book passes on Revvie and show the ticket code at the gate."
        />
        <Card padding="lg" className="gap-5">
          {mode === 'edit' ? (
            <>
              {existingTiers && existingTiers.length > 0 ? (
                <ul className="divide-y divide-hairline rounded-sm bg-elevated">
                  {existingTiers.map((t) => (
                    <li
                      key={t.id}
                      className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3.5 py-3"
                    >
                      <span className="min-w-0 flex-1 type-body-dense text-text-primary">
                        {t.name}
                      </span>
                      <span className="type-caption tabular-nums text-text-secondary">
                        {formatRupees(t.price)} · {t.quantity - t.availableQuantity} of{' '}
                        {t.quantity} booked
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="type-body-dense text-text-muted">
                  This event has no ticket types.
                </p>
              )}
              <p className="type-caption text-text-muted">
                Ticket types and prices can&apos;t be changed after the event is created.
              </p>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-[7px]">
                <Label id="event-ticketing-label">Entry</Label>
                <ChoiceGroup
                  name="event-ticketing"
                  labelledBy="event-ticketing-label"
                  value={draft.ticketing}
                  onChange={(v) => set('ticketing', v)}
                  options={[
                    { value: 'free', label: 'Free entry' },
                    { value: 'tiers', label: 'Ticket types' },
                  ]}
                />
              </div>
              {draft.ticketing === 'tiers' && (
                <div className="flex flex-col gap-4">
                  {draft.tiers.map((tier, i) => {
                    const f = errors.tierFields?.[i] ?? {}
                    return (
                      <div
                        key={i}
                        className="border-t border-hairline pt-4 first:border-t-0 first:pt-0"
                      >
                        <fieldset className="flex min-w-0 flex-col gap-4">
                          <legend className="mb-1 type-label text-text-muted">
                            Ticket type {i + 1}
                          </legend>
                          <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                            <FormField label="Name" error={f.name}>
                              <Input
                                value={tier.name}
                                maxLength={60}
                                placeholder={i === 0 ? 'General' : 'Paddock pass'}
                                onChange={(e) => setTier(i, { name: e.target.value })}
                              />
                            </FormField>
                            <FormField label="Price (₹)" error={f.price} hint="0 = free">
                              <Input
                                inputMode="decimal"
                                value={tier.price}
                                placeholder="0"
                                onChange={(e) => setTier(i, { price: e.target.value })}
                              />
                            </FormField>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <FormField label="Passes available" error={f.quantity}>
                              <Input
                                inputMode="numeric"
                                value={tier.quantity}
                                onChange={(e) => setTier(i, { quantity: e.target.value })}
                              />
                            </FormField>
                            <FormField label="Max per booking" error={f.maxPerUser}>
                              <Input
                                inputMode="numeric"
                                value={tier.maxPerUser}
                                onChange={(e) =>
                                  setTier(i, { maxPerUser: e.target.value })
                                }
                              />
                            </FormField>
                          </div>
                          <FormField
                            label="What it includes"
                            optional
                            error={f.description}
                          >
                            <Input
                              value={tier.description}
                              maxLength={300}
                              onChange={(e) =>
                                setTier(i, { description: e.target.value })
                              }
                            />
                          </FormField>
                          {draft.tiers.length > 1 && (
                            <Button
                              type="button"
                              variant="destructive-soft"
                              size="sm"
                              className="w-fit"
                              onClick={() =>
                                set(
                                  'tiers',
                                  draft.tiers.filter((_, j) => j !== i),
                                )
                              }
                            >
                              <TrashIcon aria-hidden />
                              Remove ticket type {i + 1}
                            </Button>
                          )}
                        </fieldset>
                      </div>
                    )
                  })}
                  {errors.tiers && <FieldMessage error>{errors.tiers}</FieldMessage>}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-fit"
                    disabled={draft.tiers.length >= MAX_TIERS}
                    onClick={() => set('tiers', [...draft.tiers, emptyTier()])}
                  >
                    <PlusIcon aria-hidden />
                    Add ticket type
                  </Button>
                </div>
              )}
            </>
          )}
          <FormField
            label="Capacity"
            optional
            error={errors.capacity}
            hint={
              mode === 'create' && draft.ticketing === 'free'
                ? `Most riders who can RSVP. Without a number, free passes stop at ${DEFAULT_FREE_CAPACITY}.`
                : 'Most riders who can RSVP.'
            }
          >
            <Input
              inputMode="numeric"
              value={draft.capacity}
              onChange={(e) => set('capacity', e.target.value)}
              className="sm:max-w-48"
            />
          </FormField>
        </Card>
      </section>

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
        <Button asChild variant="secondary">
          <Link href={cancelHref}>Cancel</Link>
        </Button>
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
