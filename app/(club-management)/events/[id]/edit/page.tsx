'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

import { ErrorState, PageHeader } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import { useGetEventQuery, useUpdateEventMutation } from '@/features/events/api'
import {
  buildUpdateEventPayload,
  draftFromEvent,
  hasErrors,
  validateEventDraft,
  type EventDraft,
  type EventDraftErrors,
} from '@/features/events/event-draft'
import type { EventItem } from '@/features/events/schemas'
import { mutationErrorMessage } from '@/features/rides/errors'

import { EventForm } from '../../_components/event-form'
import { useHostClubs } from '../../_components/use-host-clubs'

export default function EditEventPage() {
  const { id } = useParams<{ id: string }>()
  const { data: event, isLoading, isFetching, isError, error, refetch } = useGetEventQuery(id)
  // 400 is how a cut-off or mistyped id comes back: no such event, and retrying cannot help.
  const httpStatus = (error as { status?: number } | undefined)?.status
  const notFound = httpStatus === 404 || httpStatus === 400

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {isLoading ? (
        <>
          <PageHeader back={{ href: `/events/${id}/manage`, label: 'Event' }} title="Edit event" />
          <Card padding="lg">
            <SkeletonText lines={8} />
          </Card>
        </>
      ) : isError || !event ? (
        <ErrorState
          variant="screen"
          what={notFound ? 'find this event' : 'load this event'}
          description={notFound ? 'It may have been deleted, or the link is wrong.' : undefined}
          error={error}
          onRetry={notFound ? undefined : refetch}
          retrying={isFetching}
          actions={
            <Button asChild variant="secondary">
              <Link href="/events/hosting">Back to events</Link>
            </Button>
          }
        />
      ) : !event.isHost ? (
        <ErrorState
          variant="screen"
          title="Only the host can edit this event"
          description="Ask the event's host or the club owner to make changes."
          actions={
            <Button asChild variant="secondary">
              <Link href={`/events/${event.id}`}>View event</Link>
            </Button>
          }
        />
      ) : event.status === 'CANCELLED' ? (
        <ErrorState
          variant="screen"
          title="This event was cancelled"
          description="Cancelled events can't be edited."
          actions={
            <Button asChild variant="secondary">
              <Link href={`/events/${event.id}/manage`}>Back to the event</Link>
            </Button>
          }
        />
      ) : (
        <EditEventForm event={event} />
      )}
    </div>
  )
}

function EditEventForm({ event }: { event: EventItem }) {
  const router = useRouter()
  const { clubs } = useHostClubs()
  const [draft, setDraft] = React.useState<EventDraft>(() => draftFromEvent(event))
  const [errors, setErrors] = React.useState<EventDraftErrors>({})
  const [updateEvent, { isLoading }] = useUpdateEventMutation()
  const clubOptions = event.club ? [{ id: event.club.id, name: event.club.name }, ...clubs] : clubs

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const found = validateEventDraft(draft, { now: new Date(), mode: 'edit' })
    setErrors(found)
    if (hasErrors(found)) {
      toast.error('Check the highlighted fields')
      return
    }
    try {
      await updateEvent({ id: event.id, data: buildUpdateEventPayload(draft, event) }).unwrap()
      toast.success('Event updated')
      router.push(`/events/${event.id}/manage`)
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't save the event. Try again."))
    }
  }

  return (
    <>
      <PageHeader
        back={{ href: `/events/${event.id}/manage`, label: event.title }}
        title="Edit event"
        description="Riders who booked see the new details on the event page."
      />
      <EventForm
        mode="edit"
        draft={draft}
        onChange={setDraft}
        errors={errors}
        clubs={clubOptions}
        existingTiers={event.ticketTiers}
        submitting={isLoading}
        submitLabel="Save changes"
        cancelHref={`/events/${event.id}/manage`}
        onSubmit={submit}
      />
    </>
  )
}
