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
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/sonner'
import type { PickerRider } from '@/features/rider-picker/api'
import { RiderPicker } from '@/features/rider-picker/rider-picker'
import { useInviteRidersMutation } from '@/features/rides/api'
import { mutationErrorMessage } from '@/features/rides/errors'

/** Backend limit per request (`POST /rides/:id/invite` accepts 1-50 user ids). */
const MAX_INVITES = 50

/**
 * Invite riders (`POST /rides/:id/invite`). Invited riders get a notification and are on the ride
 * only once they accept.
 */
export function InviteRidersDialog({
  rideId,
  open,
  onOpenChange,
  excludeIds,
}: {
  rideId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  excludeIds: string[]
}) {
  const [selected, setSelected] = React.useState<PickerRider[]>([])
  const [message, setMessage] = React.useState('')
  const [invite, { isLoading }] = useInviteRidersMutation()

  const reset = () => {
    setSelected([])
    setMessage('')
  }

  // Every way of closing discards the draft, the Cancel button included.
  const close = () => {
    reset()
    onOpenChange(false)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selected.length === 0) return
    try {
      const res = await invite({
        rideId,
        userIds: selected.map((r) => r.id),
        message: message.trim() || undefined,
      }).unwrap()
      const n = res?.notificationsSent ?? selected.length
      toast.success(`Invited ${n} ${n === 1 ? 'rider' : 'riders'}`, {
        description: 'They get a notification in the Revvie app and join once they accept.',
      })
      close()
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't send the invites. Try again."))
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) onOpenChange(true)
        else close()
      }}
    >
      <DialogContent size="lg" className="max-h-[calc(100dvh-48px)] overflow-y-auto">
        <form onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Invite riders</DialogTitle>
            <DialogDescription>
              Find riders by name or username. They get a notification and join once they accept.
            </DialogDescription>
          </DialogHeader>

          <RiderPicker
            selected={selected}
            onChange={setSelected}
            excludeIds={excludeIds}
            max={MAX_INVITES}
          />

          <FormField label="Message" optional hint={`${message.length}/500`}>
            <Textarea
              rows={3}
              maxLength={500}
              value={message}
              placeholder="Meet at the fuel station 15 minutes early."
              onChange={(e) => setMessage(e.target.value)}
            />
          </FormField>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={selected.length === 0} loading={isLoading}>
              Invite
              {selected.length > 0 && ` ${selected.length} ${selected.length === 1 ? 'rider' : 'riders'}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
