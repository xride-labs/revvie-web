'use client'

import * as React from 'react'
import { CheckIcon, ImageIcon, PlusIcon, XIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/sonner'
import { cn } from '@/lib/utils'

import type { PendingPhoto } from './publish-listing'
import { ACCEPTED_PHOTO_TYPES, MAX_PHOTOS, photoProblem } from './prepare-image'

export interface PhotoItem extends PendingPhoto {
  previewUrl: string
}

let photoSeq = 0

/** The picked photos, with their preview URLs released on removal and on leaving the page. */
export function useListingPhotos() {
  const [photos, setPhotos] = React.useState<PhotoItem[]>([])
  const ref = React.useRef(photos)
  React.useEffect(() => {
    ref.current = photos
  }, [photos])
  React.useEffect(() => () => ref.current.forEach((p) => URL.revokeObjectURL(p.previewUrl)), [])

  const add = (items: PhotoItem[]) =>
    setPhotos((prev) => [...prev, ...items].slice(0, MAX_PHOTOS))
  const remove = (id: string) =>
    setPhotos((prev) => {
      const photo = prev.find((p) => p.id === id)
      if (photo) URL.revokeObjectURL(photo.previewUrl)
      return prev.filter((p) => p.id !== id)
    })

  return { photos, add, remove }
}

/**
 * Listing photos: pick or drop up to 10, first one is the cover. Photos already uploaded to a
 * draft (after a failed publish) are locked, since removing them would need a separate media
 * delete; everything else can be removed. Object URLs are revoked by the parent on remove
 * and on unmount.
 */
export function ListingPhotosField({
  photos,
  uploadedIds,
  disabled,
  onAdd,
  onRemove,
  describedBy,
}: {
  photos: PhotoItem[]
  uploadedIds: string[]
  disabled?: boolean
  onAdd: (items: PhotoItem[]) => void
  onRemove: (id: string) => void
  describedBy?: string
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = React.useState(false)
  const remaining = MAX_PHOTOS - photos.length

  const addFiles = (files: FileList | File[]) => {
    const list = Array.from(files)
    const problems: string[] = []
    const accepted: PhotoItem[] = []
    for (const file of list) {
      const problem = photoProblem(file)
      if (problem) problems.push(problem)
      else if (accepted.length < remaining) {
        photoSeq += 1
        accepted.push({ id: `photo-${photoSeq}`, file, previewUrl: URL.createObjectURL(file) })
      }
    }
    const skipped = list.length - problems.length - accepted.length
    if (problems.length) toast.error(problems[0], problems.length > 1 ? { description: `${problems.length - 1} more skipped.` } : undefined)
    if (skipped > 0) toast(`Only ${MAX_PHOTOS} photos per listing`, { description: `${skipped} not added.` })
    if (accepted.length) onAdd(accepted)
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_PHOTO_TYPES.join(',')}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          if (event.target.files) addFiles(event.target.files)
          event.target.value = ''
        }}
      />

      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5" aria-label="Selected photos">
          {photos.map((photo, index) => {
            const uploaded = uploadedIds.includes(photo.id)
            return (
              <li key={photo.id} className="relative">
                <div className="aspect-square overflow-hidden rounded-sm bg-elevated">
                  <img
                    src={photo.previewUrl}
                    alt={`Photo ${index + 1}${index === 0 ? ', cover' : ''}`}
                    className="size-full object-cover"
                  />
                </div>
                {index === 0 && (
                  <span className="absolute bottom-1.5 left-1.5 rounded-full bg-photo-scrim px-2 py-0.5 font-display text-[11px] leading-4 font-bold text-ink-on-photo">
                    Cover
                  </span>
                )}
                {uploaded ? (
                  <span
                    className="absolute top-1.5 right-1.5 inline-flex size-7 items-center justify-center rounded-full bg-photo-scrim text-ink-on-photo"
                    title="Uploaded"
                  >
                    <CheckIcon size={14} weight="bold" aria-hidden />
                    <span className="sr-only">Uploaded</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onRemove(photo.id)}
                    aria-label={`Remove photo ${index + 1}`}
                    className="hit-area absolute top-1.5 right-1.5 inline-flex size-7 items-center justify-center rounded-full border border-photo-glass-border bg-photo-scrim text-ink-on-photo transition-colors hover:bg-error-fill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:opacity-50"
                  >
                    <XIcon size={14} weight="bold" aria-hidden />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {remaining > 0 && (
        <div
          onDragOver={(event) => {
            if (disabled) return
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            if (!disabled && event.dataTransfer.files.length) addFiles(event.dataTransfer.files)
          }}
          className={cn(
            'flex flex-col items-center gap-3 rounded-sm border border-dashed px-4 py-6 text-center transition-colors',
            dragging ? 'border-brand-primary bg-brand-primary-soft' : 'border-border-light bg-elevated',
          )}
        >
          <ImageIcon size={24} className="text-text-muted" aria-hidden />
          <p className="type-body-dense text-text-secondary">
            Drop photos here, or
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            aria-describedby={describedBy}
          >
            <PlusIcon aria-hidden />
            {photos.length ? 'Add more photos' : 'Choose photos'}
          </Button>
        </div>
      )}
    </div>
  )
}
