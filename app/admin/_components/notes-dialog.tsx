'use client'

import { useState } from 'react'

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

/**
 * A decision with an optional note that the backend stores (business `verificationNotes`,
 * campaign `reviewNotes`). The parent remounts it per open (key) so the note starts empty.
 */
export function NotesDialog({
  open,
  onOpenChange,
  title,
  description,
  noteLabel = 'Note',
  noteHint,
  maxLength,
  confirmLabel,
  destructive,
  loading,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  noteLabel?: string
  noteHint?: string
  maxLength: number
  confirmLabel: string
  destructive?: boolean
  loading?: boolean
  onConfirm: (note: string) => void
}) {
  const [note, setNote] = useState('')
  const tooLong = note.trim().length > maxLength
  return (
    <Dialog open={open} onOpenChange={(o) => (!loading ? onOpenChange(o) : undefined)}>
      <DialogContent size="form">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form
          id="notes-dialog-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!tooLong) onConfirm(note.trim())
          }}
        >
          <FormField
            label={noteLabel}
            optional
            hint={noteHint}
            error={
              tooLong
                ? `Keep the note under ${maxLength.toLocaleString('en-IN')} characters.`
                : undefined
            }
          >
            <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
          </FormField>
        </form>
        <DialogFooter>
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="notes-dialog-form"
            variant={destructive ? 'destructive' : 'default'}
            loading={loading}
            disabled={tooLong}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
