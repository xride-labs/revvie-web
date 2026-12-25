'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

import { ConfirmDialog, SectionHeader } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { useDeleteClubMutation } from '@/features/clubs/api'

import { runWithToast } from '../../../_components/club-ui'

/**
 * Delete the club (`DELETE /clubs/:id`, owner or platform admin only). This is the single
 * delete flow: the club page's old second delete dialog is gone. Typing the club name
 * confirms.
 */
export function DangerTab({ clubId, clubName }: { clubId: string; clubName: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [deleteClub, { isLoading }] = useDeleteClubMutation()

  return (
    <Card padding="lg" className="gap-4 border-error/25">
      <SectionHeader
        title="Delete this club"
        as="h2"
        description="Removes the club, its member list, groups, group chats and club events. Rides and market listings stay but lose their link to the club. This cannot be undone."
      />
      <div>
        <Button variant="destructive-soft" onClick={() => setOpen(true)}>
          Delete club
        </Button>
      </div>

      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setTyped('')
        }}
        title={`Delete ${clubName}?`}
        description="Type the club name to confirm."
        confirmLabel="Delete forever"
        destructive
        loading={isLoading}
        confirmDisabled={typed.trim() !== clubName.trim()}
        onConfirm={async () => {
          const ok = await runWithToast(() => deleteClub(clubId).unwrap(), {
            success: 'Club deleted',
            error: "Couldn't delete the club",
          })
          if (ok) {
            setOpen(false)
            router.push('/clubs')
          }
        }}
      >
        <FormField label="Club name">
          <Input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={clubName}
            autoComplete="off"
          />
        </FormField>
      </ConfirmDialog>
    </Card>
  )
}
