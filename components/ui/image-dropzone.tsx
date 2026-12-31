'use client'

import React, { useState, useRef, useCallback } from 'react'
import Image from 'next/image'
import {
  CloudArrowUpIcon as UploadCloud,
  XIcon as X,
  CircleNotchIcon as Loader2,
  ArrowsClockwiseIcon as RefreshCw,
  WarningCircleIcon as AlertCircle,
} from '@phosphor-icons/react'
import { compressImageDataUrl } from '@/components/brand/compress-image'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { fileToDataUrl } from '@/lib/media-utils'
import { toast } from 'sonner'

export interface ImageDropzoneProps {
  label?: string
  description?: string
  value?: string | null
  aspectRatio?: 'square' | 'banner' | 'video' | 'any'
  /** @deprecated ignored: photos are resized, so their size on disk no longer matters. */
  maxSizeMB?: number
  disabled?: boolean
  className?: string
  onUpload: (dataUrl: string, file: File) => Promise<string | void> | Promise<void> | void
  onRemove?: () => void
}

// `w-0 min-w-full`, not `w-full`: a min height with a ratio also sets a min width (140px at 3:1 is
// 420px), which pushed forms and dialogs off the side of a phone.
const ASPECT_STYLES = {
  square: 'aspect-square max-w-[200px]',
  banner: 'aspect-[3/1] w-0 min-w-full min-h-[140px]',
  video: 'aspect-[16/9] w-0 min-w-full min-h-[160px]',
  any: 'min-h-[140px] w-full',
}

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_EDGE_PX = 1600
/** Only to keep the browser from choking while it decodes. Camera photos are far smaller. */
const MAX_SOURCE_MB = 25
/** Vercel refuses a request over 4.5 MB; this leaves room for the rest of the body. */
const MAX_UPLOAD_CHARS = 4_000_000

export function ImageDropzone({
  label,
  description,
  value,
  aspectRatio = 'square',
  disabled = false,
  className,
  onUpload,
  onRemove,
}: ImageDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const processFile = useCallback(
    async (file: File) => {
      setErrorMsg(null)

      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        const err = 'Choose a JPG, PNG or WebP picture.'
        setErrorMsg(err)
        toast.error(err)
        return
      }

      if (file.size > MAX_SOURCE_MB * 1024 * 1024) {
        const err = `Choose a picture under ${MAX_SOURCE_MB} MB.`
        setErrorMsg(err)
        toast.error(err)
        return
      }

      try {
        setIsUploading(true)
        const dataUrl = await compressImageDataUrl(await fileToDataUrl(file), {
          maxEdge: MAX_EDGE_PX,
        })
        if (dataUrl.length > MAX_UPLOAD_CHARS) {
          throw new Error(
            'This picture is still too large after resizing. Choose a smaller one.',
          )
        }
        await onUpload(dataUrl, file)
      } catch (err: unknown) {
        console.error('Image dropzone upload error:', err)
        const msg = err instanceof Error ? err.message : 'Upload failed'
        setErrorMsg(msg)
        toast.error(msg)
      } finally {
        setIsUploading(false)
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
      }
    },
    [onUpload],
  )

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled && !isUploading) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    if (disabled || isUploading) return

    const file = e.dataTransfer.files?.[0]
    if (file) {
      await processFile(file)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      await processFile(file)
    }
  }

  const inputId = React.useId()

  return (
    <div className={cn('space-y-[7px]', className)}>
      {label && <Label htmlFor={inputId}>{label}</Label>}

      {value ? (
        <div
          className={cn(
            'relative overflow-hidden rounded-lg border border-border bg-elevated group',
            ASPECT_STYLES[aspectRatio],
          )}
        >
          <Image
            src={value}
            alt={label || 'Uploaded image'}
            fill
            className="object-cover"
            unoptimized
          />
          {isUploading && (
            <div
              role="status"
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-scrim"
            >
              <Loader2 className="size-6 animate-spin text-white" aria-hidden />
              <span className="type-caption text-white">Uploading…</span>
            </div>
          )}
          {/* Touch screens have no hover, so there the buttons sit on the picture. */}
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-scrim opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:items-end [@media(hover:none)]:bg-transparent [@media(hover:none)]:pb-2 [@media(hover:none)]:opacity-100">
            <Button
              type="button"
              size="xs"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading || disabled}
            >
              <RefreshCw className="size-3.5" />
              Replace
            </Button>
            {onRemove && (
              <Button
                type="button"
                size="xs"
                variant="destructive"
                onClick={onRemove}
                disabled={isUploading || disabled}
              >
                <X className="size-3.5" />
                Remove
              </Button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || isUploading}
          aria-describedby={errorMsg ? `${inputId}-error` : undefined}
          className={cn(
            ASPECT_STYLES[aspectRatio],
            'flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-center transition-colors',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
            'disabled:cursor-not-allowed disabled:opacity-50',
            isDragging
              ? 'border-brand-primary bg-brand-primary-soft'
              : 'border-border-light bg-elevated hover:border-text-muted',
          )}
        >
          {isUploading ? (
            <>
              <Loader2 className="size-6 animate-spin text-brand-primary" />
              <span className="type-caption text-text-secondary">Uploading…</span>
            </>
          ) : (
            <>
              <UploadCloud className="size-6 text-text-muted" />
              <span className="type-body-dense text-text-primary">
                Drag an image here or{' '}
                <span className="text-brand-primary-text underline">browse</span>
              </span>
              <span className="type-caption text-text-muted">
                {description || 'JPG, PNG or WebP'}
              </span>
            </>
          )}
        </button>
      )}

      {errorMsg && (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="flex items-center gap-1 type-caption text-error-text"
        >
          <AlertCircle className="size-3.5 shrink-0" />
          {errorMsg}
        </p>
      )}

      <input
        id={inputId}
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_MIME_TYPES.join(',')}
        onChange={handleFileChange}
        className="sr-only"
        tabIndex={-1}
        disabled={disabled || isUploading}
      />
    </div>
  )
}
