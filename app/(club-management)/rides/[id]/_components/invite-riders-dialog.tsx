'use client'

import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormField } from '@/components/ui/form-field'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/sonner'
import type { PickerRider } from '@/features/rider-picker/api'
import { RiderPicker } from '@/features/rider-picker/rider-picker'
import { useInviteRidersMutation } from '@/features/rides/api'
import { mutationErrorMessage } from '@/features/rides/errors'

/** Backend limit per request (`POST /rides/:id/invite` accepts 1-50 user ids). */
const MAX_INVITES = 50

/**
 * Invite riders (`POST /rides/:id/invite`). Invited riders get a notification and land in the
 * join requests to approve; "Add them straight away" (`directAdd`) confirms them instead.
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
  const [directAdd, setDirectAdd] = React.useState(false)
  const [invite, { isLoading }] = useInviteRidersMutation()

  const reset = () => {
    setSelected([])
    setMessage('')
    setDirectAdd(false)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selected.length === 0) return
    try {
      const res = await invite({
        rideId,
        userIds: selected.map((r) => r.id),
        message: message.trim() || undefined,
        directAdd,
      }).unwrap()
      const n = res?.notificationsSent ?? selected.length
      toast.success(
        directAdd
          ? `Added ${n} ${n === 1 ? 'rider' : 'riders'}`
          : `Invited ${n} ${n === 1 ? 'rider' : 'riders'}`,
        { description: 'They get a notification in the Revvie app.' },
      )
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't send the invites. Try again."))
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset()
        onOpenChange(next)
      }}
    >
      <DialogContent size="lg" className="max-h-[calc(100dvh-48px)] overflow-y-auto">
        <form onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Invite riders</DialogTitle>
            <DialogDescription>
              Find riders by name or username. They get a notification about this ride.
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

          <div className="flex items-start gap-3">
            <Checkbox
              id="invite-direct-add"
              checked={directAdd}
              onCheckedChange={(v) => setDirectAdd(v === true)}
              className="mt-0.5"
            />
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="invite-direct-add">Add them straight away</Label>
              <p className="type-caption text-text-muted">
                They join as confirmed riders. Leave this off to send an invite that you approve
                like a join request.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={selected.length === 0} loading={isLoading}>
              {directAdd ? 'Add' : 'Invite'}
              {selected.length > 0 && ` ${selected.length} ${selected.length === 1 ? 'rider' : 'riders'}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
