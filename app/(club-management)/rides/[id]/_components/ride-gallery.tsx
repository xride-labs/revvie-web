'use client'

import * as React from 'react'
import { ImagesIcon } from '@phosphor-icons/react'

import { SectionHeader } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FieldMessage } from '@/components/ui/form-field'
import { Label } from '@/components/ui/label'
import { toast } from '@/components/ui/sonner'
import { useAppDispatch } from '@/core/store/hooks'
import { useUploadRideMediaMutation } from '@/features/media/api'
import { ridesApiSlice } from '@/features/rides/api'
import { mutationErrorMessage } from '@/features/rides/errors'

import { prepareImageForUpload } from '../../../profile/_components/prepare-image'

/** Photos are resized before upload; this only stops the browser choking on a huge file. */
const MAX_FILE_MB = 25

/** Photos on the ride record (`ride.images`). The organiser can add more. */
export function RideGallery({
  rideId,
  images,
  canUpload,
}: {
  rideId: string
  images: string[]
  canUpload: boolean
}) {
  const [open, setOpen] = React.useState(false)

  if (images.length === 0 && !canUpload) return null

  return (
    <section aria-labelledby="ride-photos">
      <SectionHeader
        id="ride-photos"
        title="Photos"
        action={
          canUpload ? (
            <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
              <ImagesIcon aria-hidden />
              Add photos
            </Button>
          ) : undefined
        }
      />
      {images.length === 0 ? (
        <Card>
          <p className="type-body-dense text-text-muted">
            No photos yet. Add a cover photo so riders recognise the ride.
          </p>
        </Card>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((url, i) => (
            <li key={`${url}-${i}`} className="aspect-[4/3] overflow-hidden rounded-lg bg-elevated">
              <img
                src={url}
                alt={`Ride photo ${i + 1}`}
                loading="lazy"
                className="size-full object-cover"
              />
            </li>
          ))}
        </ul>
      )}
      {canUpload && <UploadPhotosDialog rideId={rideId} open={open} onOpenChange={setOpen} />}
    </section>
  )
}

function UploadPhotosDialog({
  rideId,
  open,
  onOpenChange,
}: {
  rideId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const dispatch = useAppDispatch()
  const [files, setFiles] = React.useState<File[]>([])
  const [error, setError] = React.useState<string | null>(null)
  const [uploading, setUploading] = React.useState(false)
  const [uploadRideMedia] = useUploadRideMediaMutation()

  const pick = (list: FileList | null) => {
    const picked = Array.from(list ?? [])
    const tooBig = picked.find((f) => f.size > MAX_FILE_MB * 1024 * 1024)
    const notImage = picked.find((f) => !f.type.startsWith('image/'))
    setError(
      notImage
        ? `${notImage.name} is not an image.`
        : tooBig
          ? `${tooBig.name} is larger than ${MAX_FILE_MB} MB.`
          : null,
    )
    setFiles(notImage || tooBig ? [] : picked)
  }

  // The file input is remounted empty each time, so the selection has to go with it on every
  // way of closing: the Cancel button does not pass through the dialog's `onOpenChange`.
  const close = () => {
    setFiles([])
    setError(null)
    onOpenChange(false)
  }

  const upload = async () => {
    if (files.length === 0) return
    setUploading(true)
    let done = 0
    try {
      for (const file of files) {
        const dataUrl = await prepareImageForUpload(file, 1600)
        await uploadRideMedia({ rideId, file: dataUrl, type: 'image' }).unwrap()
        done += 1
      }
      toast.success(done === 1 ? 'Photo added' : `${done} photos added`)
      close()
    } catch (err) {
      toast.error(
        done > 0
          ? `${done} of ${files.length} photos uploaded. ${mutationErrorMessage(err, 'The rest failed.')}`
          : mutationErrorMessage(err, "Couldn't upload the photos. Try again."),
      )
    } finally {
      setUploading(false)
      // The upload endpoint appends to ride.images; refetch the ride to show them.
      if (done > 0) dispatch(ridesApiSlice.util.invalidateTags([{ type: 'Ride', id: rideId }]))
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (uploading) return
        if (next) onOpenChange(true)
        else close()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add photos</DialogTitle>
          <DialogDescription>JPG, PNG or WebP, up to {MAX_FILE_MB} MB each.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-[7px]">
          <Label htmlFor="ride-photo-files">Photos</Label>
          <input
            id="ride-photo-files"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            aria-invalid={error ? true : undefined}
            aria-describedby="ride-photo-files-message"
            onChange={(e) => pick(e.target.files)}
            className="min-h-12 w-full rounded-sm border border-border bg-elevated px-3.5 py-2.5 type-body-dense text-text-secondary file:mr-3 file:rounded-xs file:border-0 file:bg-surface-light file:px-3 file:py-1.5 file:font-display file:text-sm file:font-semibold file:text-text-primary focus-visible:border-brand-primary focus-visible:outline-none"
          />
          <FieldMessage id="ride-photo-files-message" error={!!error}>
            {error ??
              (files.length
                ? `${files.length} ${files.length === 1 ? 'photo' : 'photos'} selected`
                : 'You can pick several at once.')}
          </FieldMessage>
        </div>
        <DialogFooter>
          <Button type="button" variant="secondary" disabled={uploading} onClick={close}>
            Cancel
          </Button>
          <Button
            onClick={upload}
            disabled={files.length === 0}
            loading={uploading}
            loadingText="Uploading"
          >
            Upload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
