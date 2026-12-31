'use client'

import * as React from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/sonner'
import { useUpdateRideMutation } from '@/features/rides/api'
import { mutationErrorMessage } from '@/features/rides/errors'
import { toDateTimeLocalValue } from '@/features/rides/format'
import type { RideDetailWithCrew, UpdateRideInput } from '@/features/rides/schemas'
import { PlaceField } from '@/features/route-places/place-field'
import type { PlaceValue } from '@/features/route-places/schemas'

import { LevelPaceFields } from '../../_components/level-pace-fields'

function placeFrom(
  label: string | null,
  lat: number | null | undefined,
  lng: number | null | undefined,
): PlaceValue | null {
  if (!label || typeof lat !== 'number' || typeof lng !== 'number') return null
  return { name: label, lat, lng }
}

interface FormState {
  title: string
  description: string
  start: PlaceValue | null
  end: PlaceValue | null
  scheduledAt: string
  distance: string
  duration: string
  experienceLevel: string
  pace: string
}

function initialState(ride: RideDetailWithCrew): FormState {
  return {
    title: ride.title,
    description: ride.description ?? '',
    start: placeFrom(ride.startLocation, ride.startLat ?? ride.latitude, ride.startLng ?? ride.longitude),
    end: placeFrom(ride.endLocation, ride.endLat, ride.endLng),
    scheduledAt: toDateTimeLocalValue(ride.scheduledAt),
    distance: ride.distance ? String(ride.distance) : '',
    duration: ride.duration ? String(ride.duration) : '',
    experienceLevel: ride.experienceLevel ?? '',
    pace: ride.pace ?? '',
  }
}

/** Edits the fields `PATCH /rides/:id` accepts. Only changed fields are sent. */
export function EditRideDialog({
  ride,
  open,
  onOpenChange,
}: {
  ride: RideDetailWithCrew
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [form, setForm] = React.useState<FormState>(() => initialState(ride))
  const [errors, setErrors] = React.useState<Partial<Record<keyof FormState, string>>>({})
  // A destination typed by hand (older rides) has no pin to clear, so removing it is its own answer.
  const [dropTypedEnd, setDropTypedEnd] = React.useState(false)
  const [updateRide, { isLoading }] = useUpdateRideMutation()

  // Reset to the saved ride every time the dialog opens.
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(initialState(ride))
      setErrors({})
      setDropTypedEnd(false)
    }
  }

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const hadStartCoords = placeFrom(
    ride.startLocation,
    ride.startLat ?? ride.latitude,
    ride.startLng ?? ride.longitude,
  )

  const typedEnd = !!ride.endLocation && !placeFrom(ride.endLocation, ride.endLat, ride.endLng)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!form.title.trim()) next.title = 'Give the ride a name.'
    if (!form.start && hadStartCoords) next.start = 'Pick a meeting point.'
    const distance = form.distance ? Number(form.distance) : undefined
    if (distance !== undefined && !(distance > 0)) next.distance = 'Enter a distance above 0.'
    const duration = form.duration ? Number(form.duration) : undefined
    if (duration !== undefined && !(Number.isInteger(duration) && duration > 0)) {
      next.duration = 'Enter whole minutes above 0.'
    }
    setErrors(next)
    if (Object.keys(next).length) return

    const data: UpdateRideInput = {}
    if (form.title.trim() !== ride.title) data.title = form.title.trim()
    if (form.description.trim() !== (ride.description ?? '').trim()) {
      data.description = form.description.trim()
    }
    if (form.start && (form.start.lat !== hadStartCoords?.lat || form.start.lng !== hadStartCoords?.lng)) {
      data.startLocation = form.start.name
      data.startLat = form.start.lat
      data.startLng = form.start.lng
    }
    if (form.end) {
      if (form.end.lat !== ride.endLat || form.end.lng !== ride.endLng) {
        data.endLocation = form.end.name
        data.endLat = form.end.lat
        data.endLng = form.end.lng
      }
    } else if (placeFrom(ride.endLocation, ride.endLat, ride.endLng)) {
      // Only a destination the field showed can have been cleared. One typed by hand in an
      // older ride has no pin, so the empty field there says nothing about it.
      data.endLocation = null
      data.endLat = null
      data.endLng = null
    } else if (dropTypedEnd) {
      data.endLocation = null
    }
    // The stored line runs between the old places; better none than the wrong one.
    if (data.startLat !== undefined || data.endLat !== undefined) data.routeData = ''
    if (form.scheduledAt && form.scheduledAt !== toDateTimeLocalValue(ride.scheduledAt)) {
      data.scheduledAt = new Date(form.scheduledAt).toISOString()
    }
    if (distance !== ride.distance && (distance !== undefined || ride.distance)) {
      data.distance = distance ?? null
    }
    if (duration !== ride.duration && (duration !== undefined || ride.duration)) {
      data.duration = duration ?? null
    }
    if (form.experienceLevel && form.experienceLevel !== ride.experienceLevel) {
      data.experienceLevel = form.experienceLevel
    }
    if (form.pace && form.pace !== ride.pace) data.pace = form.pace

    if (Object.keys(data).length === 0) {
      onOpenChange(false)
      return
    }
    try {
      await updateRide({ rideId: ride.id, data }).unwrap()
      toast.success('Ride updated')
      onOpenChange(false)
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't save your changes. Try again."))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" className="max-h-[calc(100dvh-48px)] overflow-y-auto">
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Edit ride</DialogTitle>
            <DialogDescription>
              Riders who already joined see the changes on the ride page.
            </DialogDescription>
          </DialogHeader>

          <FormField label="Ride name" error={errors.title}>
            <Input
              value={form.title}
              maxLength={200}
              onChange={(e) => set('title', e.target.value)}
            />
          </FormField>

          <FormField label="Description" optional>
            <Textarea
              rows={4}
              maxLength={2000}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </FormField>

          <PlaceField
            label="Meeting point"
            value={form.start}
            onChange={(v) => set('start', v)}
            error={errors.start}
            hint={!hadStartCoords && !form.start ? `Currently "${ride.startLocation}". Search to pin it on the map.` : undefined}
          />
          <PlaceField
            label="Destination"
            optional
            value={form.end}
            near={form.start}
            onChange={(v) => set('end', v)}
            hint={
              form.end || !ride.endLocation ? undefined : dropTypedEnd ? (
                'The destination is removed when you save.'
              ) : typedEnd ? (
                <>
                  Currently &quot;{ride.endLocation}&quot;.{' '}
                  <button
                    type="button"
                    className="text-brand-primary-text underline underline-offset-4"
                    onClick={() => setDropTypedEnd(true)}
                  >
                    Remove it
                  </button>
                </>
              ) : (
                `Currently "${ride.endLocation}".`
              )
            }
          />

          <FormField label="Date and meeting time">
            <Input
              type="datetime-local"
              value={form.scheduledAt}
              onChange={(e) => set('scheduledAt', e.target.value)}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Planned distance (km)" optional error={errors.distance}>
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                step="0.1"
                value={form.distance}
                onChange={(e) => set('distance', e.target.value)}
              />
            </FormField>
            <FormField label="Planned duration (minutes)" optional error={errors.duration}>
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={form.duration}
                onChange={(e) => set('duration', e.target.value)}
              />
            </FormField>
          </div>

          <LevelPaceFields
            level={form.experienceLevel}
            pace={form.pace}
            onLevelChange={(v) => set('experienceLevel', v)}
            onPaceChange={(v) => set('pace', v)}
          />

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isLoading} loadingText="Saving">
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
