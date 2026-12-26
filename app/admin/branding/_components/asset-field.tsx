'use client'

import { useId, useRef, useState } from 'react'
import { ImageIcon, UploadSimpleIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { FieldMessage } from '@/components/ui/form-field'
import { describeError } from '@/components/patterns'
import { useUploadBrandAssetMutation } from '@/features/admin/api'

const ACCEPT = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
const MAX_MB = 5

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result ?? ''))
    r.onerror = () => reject(new Error('Couldn’t read the file.'))
    r.readAsDataURL(file)
  })
}

/**
 * One brand asset: a contained thumbnail (logos must not be cropped, so this doesn't use the
 * cover-style ImageDropzone), the stored URL and Upload/Replace. Uploading goes to
 * `POST /admin/branding/upload` (Cloudinary) straight away; the new URL is saved with the form.
 */
export function AssetField({
  label,
  description,
  type,
  value,
  error,
  onChange,
  onRemove,
  disabled,
}: {
  label: string
  description: string
  type: 'logo' | 'icon' | 'favicon'
  value: string | null | undefined
  error?: string
  onChange: (url: string) => void
  /** Only for optional assets (favicon); logo and icon must always have a URL. */
  onRemove?: () => void
  disabled?: boolean
}) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [upload, { isLoading }] = useUploadBrandAssetMutation()
  const [problem, setProblem] = useState<string | null>(null)
  const message = problem ?? error

  const pick = async (file: File | undefined) => {
    if (!file) return
    setProblem(null)
    if (!ACCEPT.includes(file.type)) {
      setProblem('Use a PNG, JPG, WebP or SVG file.')
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setProblem(`Use a file under ${MAX_MB} MB.`)
      return
    }
    try {
      const dataUrl = await readAsDataUrl(file)
      const res = await upload({ file: dataUrl, type }).unwrap()
      onChange(res.secureUrl || res.url)
    } catch (err) {
      setProblem(`Upload failed: ${describeError(err).message}`)
    } finally {
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border bg-canvas">
        {value ? (
          // Remote Cloudinary URL of unknown size; a plain img keeps it contained.
          <img src={value} alt={`Current ${label.toLowerCase()}`} className="size-full object-contain p-1.5" />
        ) : (
          <ImageIcon size={24} className="text-text-muted" aria-hidden />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p id={`${id}-label`} className="type-title-sm text-text-primary">
          {label}
        </p>
        <p className="type-caption text-text-muted">{description}</p>
        {value ? (
          <p className="truncate font-mono text-xs text-text-muted" title={value}>
            {value}
          </p>
        ) : null}
        {message ? (
          <FieldMessage id={`${id}-error`} error>
            {message}
          </FieldMessage>
        ) : null}
      </div>
      <div className="flex shrink-0 gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => void pick(e.target.files?.[0])}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={isLoading}
          loadingText="Uploading"
          disabled={disabled}
          aria-describedby={message ? `${id}-error` : undefined}
          aria-label={`${value ? 'Replace' : 'Upload'} ${label.toLowerCase()}`}
          onClick={() => inputRef.current?.click()}
        >
          <UploadSimpleIcon size={18} aria-hidden />
          {value ? 'Replace' : 'Upload'}
        </Button>
        {value && onRemove ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled || isLoading}
            aria-label={`Remove ${label.toLowerCase()}`}
            onClick={onRemove}
          >
            Remove
          </Button>
        ) : null}
      </div>
    </div>
  )
}
