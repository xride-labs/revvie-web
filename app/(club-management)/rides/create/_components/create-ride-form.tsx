'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { PlusIcon, XIcon } from '@phosphor-icons/react'

import { PageHeader, SectionHeader } from '@/components/patterns'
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
import { toast } from '@/components/ui/sonner'
import { useUploadRideMediaMutation } from '@/features/media/api'
import { useCreateRideMutation } from '@/features/rides/api'
import { mutationErrorMessage } from '@/features/rides/errors'
import type { CreateRideInput } from '@/features/rides/schemas'
import { useRoutePlacesEstimateMutation } from '@/features/route-places/api'
import { PlaceField } from '@/features/route-places/place-field'
import type { PlaceValue } from '@/features/route-places/schemas'

import {
  ACCEPTED_IMAGE_TYPES,
  prepareImageForUpload,
} from '../../../profile/_components/prepare-image'
import { LevelPaceFields } from '../../_components/level-pace-fields'
import { buildCreateRidePayload, validateRideDraft, type RideDraft } from './ride-draft'

/** Backend cap on stored waypoints (`createRideSchema.waypoints.max(10)`). */
const MAX_STOPS = 10
/** Photos are resized before upload; this only stops the browser choking on a huge file. */
const MAX_PHOTO_MB = 25

const PRIVACY_OPTIONS = [
  { value: 'default', label: 'Your default setting' },
  { value: 'PUBLIC', label: 'Anyone on Revvie' },
  { value: 'FRIENDS_ONLY', label: 'Friends only' },
] as const

const EMPTY: RideDraft = {
  title: '',
  description: '',
  start: null,
  end: null,
  stops: [],
  date: '',
  time: '',
  distance: '',
  duration: '',
  experienceLevel: '',
  pace: '',
  privacy: 'default',
}

export function CreateRideForm() {
  const router = useRouter()
  const [draft, setDraft] = React.useState<RideDraft>(EMPTY)
  const [errors, setErrors] = React.useState<ReturnType<typeof validateRideDraft>>({})
  const [pendingStop, setPendingStop] = React.useState<PlaceValue | null>(null)
  const [addingStop, setAddingStop] = React.useState(false)
  const [photos, setPhotos] = React.useState<File[]>([])
  const [photoError, setPhotoError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  const [createRide] = useCreateRideMutation()
  const [uploadRideMedia] = useUploadRideMediaMutation()
  const [estimateRoute, { isLoading: estimating }] = useRoutePlacesEstimateMutation()

  const set = <K extends keyof RideDraft>(key: K, value: RideDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  const addStop = () => {
    if (!pendingStop) return
    set('stops', [...draft.stops, pendingStop])
    setPendingStop(null)
    setAddingStop(false)
  }

  const estimate = async () => {
    if (!draft.start || !draft.end) return
    try {
      const res = await estimateRoute({
        points: [draft.start, ...draft.stops, draft.end],
      }).unwrap()
      const route = res.routes[0]
      if (res.code !== 'Ok' || !route) {
        toast.error('No road route found between these places')
        return
      }
      setDraft((d) => ({
        ...d,
        distance: String(Math.round(route.distance / 100) / 10),
        duration: String(Math.max(1, Math.round(route.duration / 60))),
      }))
      toast.success('Distance and time filled in', {
        description: 'Riding time without stops. Adjust it if you plan breaks.',
      })
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't estimate the route right now."))
    }
  }

  const pickPhotos = (list: FileList | null) => {
    const picked = Array.from(list ?? [])
    const bad = picked.find(
      (f) =>
        !(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(f.type) ||
        f.size > MAX_PHOTO_MB * 1024 * 1024,
    )
    if (bad) {
      setPhotoError(`${bad.name} is not a JPG, PNG or WebP photo under ${MAX_PHOTO_MB} MB.`)
      setPhotos([])
      return
    }
    setPhotoError(null)
    setPhotos(picked)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const found = validateRideDraft(draft, new Date())
    setErrors(found)
    if (Object.keys(found).length) {
      toast.error('Check the highlighted fields')
      return
    }

    setSubmitting(true)
    let rideId: string | null = null
    try {
      const payload: CreateRideInput = buildCreateRidePayload(draft)
      const { ride } = await createRide(payload).unwrap()
      rideId = ride.id
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't create the ride. Try again."))
      setSubmitting(false)
      return
    }

    let uploaded = 0
    for (const file of photos) {
      try {
        await uploadRideMedia({
          rideId,
          file: await prepareImageForUpload(file, 1600),
          type: 'image',
        }).unwrap()
        uploaded += 1
      } catch {
        // Reported below; the ride itself exists.
      }
    }
    if (photos.length && uploaded < photos.length) {
      toast.warning('Ride created, but some photos did not upload', {
        description: 'Add them again from the ride page.',
      })
    } else {
      toast.success('Ride created', {
        description: 'Share it so riders can ask to join.',
      })
    }
    router.push(`/rides/${rideId}`)
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        back={{ href: '/rides', label: 'Rides' }}
        title="Create a ride"
        description="Riders find it on Revvie and ask to join; you approve who rides. The ride itself runs live in the Revvie app."
      />

      <form onSubmit={submit} noValidate className="flex flex-col gap-8">
        <section aria-labelledby="create-basics">
          <SectionHeader id="create-basics" title="The basics" />
          <Card padding="lg" className="gap-5">
            <FormField label="Ride name" error={errors.title}>
              <Input
                value={draft.title}
                maxLength={200}
                placeholder="Sunrise loop to Nandi Hills"
                onChange={(e) => set('title', e.target.value)}
              />
            </FormField>
            <FormField
              label="Description"
              optional
              hint="Route highlights, fuel stops, gear riders should bring."
            >
              <Textarea
                rows={4}
                maxLength={2000}
                value={draft.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </FormField>
          </Card>
        </section>

        <section aria-labelledby="create-route">
          <SectionHeader
            id="create-route"
            title="Route"
            description="Places are looked up through Revvie's own map service."
          />
          <Card padding="lg" className="gap-5">
            <PlaceField
              label="Meeting point"
              value={draft.start}
              onChange={(v) => set('start', v)}
              placeholder="Search for a fuel station, café, landmark"
              error={errors.start}
            />

            <div className="flex flex-col gap-[7px]">
              <Label>
                Stops{' '}
                <span className="font-sans font-normal text-text-muted">(optional)</span>
              </Label>
              {draft.stops.length > 0 && (
                <ol className="divide-y divide-hairline rounded-sm bg-elevated">
                  {draft.stops.map((stop, i) => (
                    <li
                      key={`${stop.lat},${stop.lng},${i}`}
                      className="flex min-h-12 items-center gap-3 py-1 pr-1 pl-3.5"
                    >
                      <span className="type-metric-sm w-5 text-text-muted">{i + 1}</span>
                      <span className="min-w-0 flex-1 type-body-dense truncate text-text-primary">
                        {stop.name}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="text-text-secondary"
                        aria-label={`Remove stop ${i + 1}, ${stop.name}`}
                        onClick={() =>
                          set(
                            'stops',
                            draft.stops.filter((_, j) => j !== i),
                          )
                        }
                      >
                        <XIcon />
                      </Button>
                    </li>
                  ))}
                </ol>
              )}
              {addingStop ? (
                <div className="flex flex-col gap-3 border-t border-hairline pt-3">
                  <PlaceField
                    label={`Stop ${draft.stops.length + 1}`}
                    value={pendingStop}
                    near={draft.stops.at(-1) ?? draft.start}
                    onChange={setPendingStop}
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={!pendingStop}
                      onClick={addStop}
                    >
                      Add stop
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setAddingStop(false)
                        setPendingStop(null)
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-fit"
                  disabled={draft.stops.length >= MAX_STOPS}
                  onClick={() => setAddingStop(true)}
                >
                  <PlusIcon aria-hidden />
                  Add a stop
                </Button>
              )}
              {draft.stops.length >= MAX_STOPS && (
                <FieldMessage>A ride can have up to {MAX_STOPS} stops.</FieldMessage>
              )}
            </div>

            <PlaceField
              label="Destination"
              optional
              value={draft.end}
              near={draft.stops.at(-1) ?? draft.start}
              onChange={(v) => set('end', v)}
              hint="Leave empty for a loop that ends where it started."
            />

            <div className="flex flex-wrap items-center gap-3 border-t border-hairline pt-4">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={!draft.start || !draft.end}
                loading={estimating}
                loadingText="Estimating"
                onClick={estimate}
              >
                Estimate distance and time
              </Button>
              <p className="type-caption text-text-muted">
                {draft.start && draft.end
                  ? 'Fills in the planned distance and riding time below.'
                  : 'Pick a meeting point and a destination first.'}
              </p>
            </div>
          </Card>
        </section>

        <section aria-labelledby="create-when">
          <SectionHeader id="create-when" title="When" />
          <Card padding="lg" className="gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Date" error={errors.date}>
                <Input
                  type="date"
                  value={draft.date}
                  onChange={(e) => set('date', e.target.value)}
                />
              </FormField>
              <FormField label="Meeting time" error={errors.time}>
                <Input
                  type="time"
                  value={draft.time}
                  onChange={(e) => set('time', e.target.value)}
                />
              </FormField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Planned distance (km)" optional error={errors.distance}>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.1"
                  value={draft.distance}
                  onChange={(e) => set('distance', e.target.value)}
                />
              </FormField>
              <FormField
                label="Planned duration (minutes)"
                optional
                error={errors.duration}
              >
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={draft.duration}
                  onChange={(e) => set('duration', e.target.value)}
                />
              </FormField>
            </div>
          </Card>
        </section>

        <section aria-labelledby="create-riders">
          <SectionHeader id="create-riders" title="Riders" />
          <Card padding="lg" className="gap-5">
            <LevelPaceFields
              level={draft.experienceLevel}
              pace={draft.pace}
              onLevelChange={(v) => set('experienceLevel', v)}
              onPaceChange={(v) => set('pace', v)}
            />
            <div className="flex flex-col gap-[7px]">
              <Label htmlFor="ride-privacy">Who can see it</Label>
              <Select
                value={draft.privacy}
                onValueChange={(v) => set('privacy', v as RideDraft['privacy'])}
              >
                <SelectTrigger id="ride-privacy" className="w-full sm:max-w-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIVACY_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldMessage>
                Your default comes from your privacy settings in the Revvie app.
              </FieldMessage>
            </div>
          </Card>
        </section>

        <section aria-labelledby="create-photos">
          <SectionHeader
            id="create-photos"
            title="Photos"
            description="Optional. The first one becomes the cover."
          />
          <Card padding="lg">
            <div className="flex flex-col gap-[7px]">
              <Label htmlFor="create-ride-photos">Photos</Label>
              <input
                id="create-ride-photos"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                aria-invalid={photoError ? true : undefined}
                aria-describedby="create-ride-photos-message"
                onChange={(e) => pickPhotos(e.target.files)}
                className="min-h-12 w-full rounded-sm border border-border bg-elevated px-3.5 py-2.5 type-body-dense text-text-secondary file:mr-3 file:rounded-xs file:border-0 file:bg-surface-light file:px-3 file:py-1.5 file:font-display file:text-sm file:font-semibold file:text-text-primary focus-visible:border-brand-primary focus-visible:outline-none"
              />
              <FieldMessage id="create-ride-photos-message" error={!!photoError}>
                {photoError ??
                  (photos.length
                    ? `${photos.length} ${photos.length === 1 ? 'photo' : 'photos'} will upload after the ride is created.`
                    : `JPG, PNG or WebP, up to ${MAX_PHOTO_MB} MB each.`)}
              </FieldMessage>
            </div>
          </Card>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
          <Button asChild variant="secondary">
            <Link href="/rides">Cancel</Link>
          </Button>
          <Button type="submit" loading={submitting} loadingText="Creating ride">
            Create ride
          </Button>
        </div>
      </form>
    </div>
  )
}
