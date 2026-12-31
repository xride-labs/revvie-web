'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  CalendarPlusIcon,
  DotsThreeIcon,
  MapTrifoldIcon,
  PencilSimpleIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import { ConfirmDialog, ShareButton } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast } from '@/components/ui/sonner'
import type { RideParticipantStatus } from '@/entities/ride/model'
import {
  useDeleteRideMutation,
  useJoinRideMutation,
  useLeaveRideMutation,
  useRespondToRideInviteMutation,
} from '@/features/rides/api'
import { mutationErrorMessage } from '@/features/rides/errors'
import type { RideDetailWithCrew } from '@/features/rides/schemas'
import { downloadText } from '@/features/trip-links/download'
import { buildIcsEvent, slugifyFileName } from '@/features/trip-links/ics'
import { googleMapsDirectionsUrl, parseRideWaypoints } from '@/features/trip-links/maps'

import { EditRideDialog } from './edit-ride-dialog'

/**
 * Page-level actions. Organiser: share, edit, delete. Everyone else: share and join / cancel
 * request / leave, or accept / decline an invite. Maps and calendar exports are real links /
 * files for everyone.
 */
export function RideActions({
  ride,
  isOrganiser,
  participantStatus,
  onDeleted,
}: {
  ride: RideDetailWithCrew
  isOrganiser: boolean
  participantStatus: RideParticipantStatus | null
  onDeleted: () => void
}) {
  const router = useRouter()
  const [editOpen, setEditOpen] = React.useState(false)
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [leaveOpen, setLeaveOpen] = React.useState(false)

  const [joinRide, { isLoading: joining }] = useJoinRideMutation()
  const [leaveRide, { isLoading: leaving }] = useLeaveRideMutation()
  const [deleteRide, { isLoading: deleting }] = useDeleteRideMutation()
  const [respondToInvite, { isLoading: answering, originalArgs: answer }] =
    useRespondToRideInviteMutation()

  const planned = ride.status === 'PLANNED'
  const ended = ride.status === 'COMPLETED' || ride.status === 'CANCELLED'
  const mapsUrl = googleMapsDirectionsUrl(
    { lat: ride.startLat ?? ride.latitude, lng: ride.startLng ?? ride.longitude, label: ride.startLocation },
    ride.endLocation || ride.endLat != null
      ? { lat: ride.endLat, lng: ride.endLng, label: ride.endLocation }
      : null,
    parseRideWaypoints(ride.waypoints),
  )

  const addToCalendar = () => {
    if (!ride.scheduledAt) return
    const start = new Date(ride.scheduledAt)
    const end = ride.duration ? new Date(start.getTime() + ride.duration * 60_000) : null
    const ics = buildIcsEvent({
      uid: `ride-${ride.id}@revvie.xride-labs.in`,
      title: ride.title,
      start,
      end,
      location: ride.startLocation,
      description: ride.description,
      url: `${window.location.origin}/r/${ride.id}`,
    })
    downloadText(ics, `${slugifyFileName(ride.title, 'revvie-ride')}.ics`, 'text/calendar')
    toast.success('Calendar file downloaded', {
      description: 'Open it to add the ride to your calendar.',
    })
  }

  const handleJoin = async () => {
    try {
      await joinRide(ride.id).unwrap()
      toast.success('Request sent', {
        description: 'The organiser will confirm your place.',
      })
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't send your request. Try again."))
    }
  }

  const handleInvite = async (accept: boolean) => {
    try {
      await respondToInvite({ rideId: ride.id, accept }).unwrap()
      toast.success(accept ? "You're on the ride" : 'Invite declined')
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't answer the invite. Try again."))
    }
  }

  const handleLeave = async () => {
    try {
      await leaveRide(ride.id).unwrap()
      setLeaveOpen(false)
      toast.success(participantStatus === 'REQUESTED' ? 'Request withdrawn' : 'You left the ride')
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't update your place. Try again."))
    }
  }

  const handleDelete = async () => {
    try {
      await deleteRide(ride.id).unwrap()
      onDeleted()
      setDeleteOpen(false)
      toast.success('Ride deleted')
      router.push('/rides')
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't delete the ride. Try again."))
    }
  }

  return (
    <>
      <ShareButton
        url={`/r/${ride.id}`}
        title={ride.title}
        text={`Ride with me on Revvie: ${ride.title}`}
        label="Share"
      />

      {!isOrganiser && planned && participantStatus === null && (
        <Button size="sm" onClick={handleJoin} loading={joining}>
          Ask to join
        </Button>
      )}
      {!isOrganiser && !ended && participantStatus === 'INVITED' && (
        <>
          <Button
            size="sm"
            onClick={() => handleInvite(true)}
            loading={answering && answer?.accept === true}
            disabled={answering}
          >
            Accept invite
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handleInvite(false)}
            loading={answering && answer?.accept === false}
            disabled={answering}
          >
            Decline
          </Button>
        </>
      )}
      {!isOrganiser && participantStatus === 'REQUESTED' && (
        <Button size="sm" variant="secondary" onClick={() => setLeaveOpen(true)}>
          Withdraw request
        </Button>
      )}
      {!isOrganiser && participantStatus === 'ACCEPTED' && planned && (
        <Button size="sm" variant="secondary" onClick={() => setLeaveOpen(true)}>
          Leave ride
        </Button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="icon-sm" aria-label="More ride actions">
            <DotsThreeIcon weight="bold" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          {mapsUrl && (
            <DropdownMenuItem asChild>
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                <MapTrifoldIcon />
                Open in Google Maps
              </a>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem disabled={!ride.scheduledAt} onSelect={addToCalendar}>
            <CalendarPlusIcon />
            Add to calendar
          </DropdownMenuItem>
          {isOrganiser && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setEditOpen(true)}>
                <PencilSimpleIcon />
                Edit ride
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
                <TrashIcon />
                Delete ride
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {isOrganiser && (
        <EditRideDialog ride={ride} open={editOpen} onOpenChange={setEditOpen} />
      )}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        destructive
        title="Delete this ride?"
        description="Riders lose their place and the ride disappears from Revvie. This can't be undone."
        confirmLabel="Delete ride"
        loading={deleting}
        onConfirm={handleDelete}
      />

      <ConfirmDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        destructive
        title={participantStatus === 'REQUESTED' ? 'Withdraw your request?' : 'Leave this ride?'}
        description={
          participantStatus === 'REQUESTED'
            ? 'The organiser will no longer see your request.'
            : 'You can ask to join again while the ride is still planned.'
        }
        confirmLabel={participantStatus === 'REQUESTED' ? 'Withdraw request' : 'Leave ride'}
        loading={leaving}
        onConfirm={handleLeave}
      />
    </>
  )
}
