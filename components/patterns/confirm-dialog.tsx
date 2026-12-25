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

/**
 * Confirm dialog (01 §4.10): 360px, centred title + message, cancel = secondary, confirm =
 * primary or (destructive) solid error fill. No icon tile above the title. Keeps itself open
 * while `onConfirm` runs and shows the spinner; close it from the caller on success.
 *
 *   <ConfirmDialog open={open} onOpenChange={setOpen} destructive
 *     title="Delete this club?" description="Members lose access. This can't be undone."
 *     confirmLabel="Delete club" loading={isDeleting} onConfirm={handleDelete} />
 */
export interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  loading?: boolean
  onConfirm: () => unknown
  /** Extra content (e.g. a reason textarea) between message and actions. */
  children?: React.ReactNode
  confirmDisabled?: boolean
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  children,
  confirmDisabled,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => (!loading ? onOpenChange(o) : undefined)}>
      <DialogContent size="alert" showCloseButton={false}>
        <DialogHeader className="items-center pr-0 text-center">
          <DialogTitle className="font-display text-lg leading-6 font-bold">
            {title}
          </DialogTitle>
          {description && (
            <DialogDescription className="text-center leading-[21px]">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>
        {children}
        <DialogFooter className="flex-col-reverse gap-2.5 sm:flex-row [&>*]:flex-1">
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            onClick={() => onConfirm()}
            loading={loading}
            disabled={confirmDisabled}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
