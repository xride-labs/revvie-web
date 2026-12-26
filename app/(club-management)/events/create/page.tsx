'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'

import { PageHeader } from '@/components/patterns'
import { toast } from '@/components/ui/sonner'
import { useCreateEventMutation } from '@/features/events/api'
import {
  buildCreateEventPayload,
  emptyEventDraft,
  hasErrors,
  validateEventDraft,
  type EventDraft,
  type EventDraftErrors,
} from '@/features/events/event-draft'
import { mutationErrorMessage } from '@/features/rides/errors'

import { EventForm } from '../_components/event-form'
import { useHostClubs } from '../_components/use-host-clubs'

export default function CreateEventPage() {
  const router = useRouter()
  const { clubs } = useHostClubs()
  const [draft, setDraft] = React.useState<EventDraft>(emptyEventDraft)
  const [errors, setErrors] = React.useState<EventDraftErrors>({})
  const [createEvent, { isLoading }] = useCreateEventMutation()

  // `?clubId=` (from a club's Events tab) preselects that club as host, once the host-club
  // list has loaded and only if the viewer can host for it. Read from the URL on the client
  // (clubs load after hydration, so nothing differs from the prerendered HTML) and applied
  // during render rather than in an effect.
  const [wantedClubId] = React.useState(() =>
    typeof window === 'undefined'
      ? null
      : new URLSearchParams(window.location.search).get('clubId'),
  )
  const [preselectDone, setPreselectDone] = React.useState(false)
  if (!preselectDone && clubs.length > 0) {
    setPreselectDone(true)
    if (wantedClubId && !draft.clubId && clubs.some((c) => c.id === wantedClubId)) {
      setDraft({ ...draft, clubId: wantedClubId })
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const found = validateEventDraft(draft, { now: new Date(), mode: 'create' })
    setErrors(found)
    if (hasErrors(found)) {
      toast.error('Check the highlighted fields')
      return
    }
    try {
      const created = await createEvent(buildCreateEventPayload(draft)).unwrap()
      toast.success('Event created', { description: 'Share the event page so riders can book.' })
      router.push(`/events/${created.id}/manage`)
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't create the event. Try again."))
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        back={{ href: '/events/hosting', label: 'Events' }}
        title="Host an event"
        description="Meetups, track days and rallies with free or paid passes. Riders book on Revvie and you check them in at the gate."
      />
      <EventForm
        mode="create"
        draft={draft}
        onChange={setDraft}
        errors={errors}
        clubs={clubs}
        submitting={isLoading}
        submitLabel="Create event"
        cancelHref="/events/hosting"
        onSubmit={submit}
      />
    </div>
  )
}
