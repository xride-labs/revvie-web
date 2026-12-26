'use client'

import * as React from 'react'
import { ImageIcon } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'
import { isHttps, isTrustedImageHost, linkHost } from './values'

interface SafeImageProps {
  src: unknown
  alt?: string
  /** Box classes (size + radius). The image covers the box. */
  className?: string
}

/**
 * The only way chat content draws a remote picture: https only, lazy, a neutral box while it
 * loads and the alt text if it fails. A host outside the trusted list is not fetched until the
 * user clicks the placeholder, which names the host (privacy: see isTrustedImageHost).
 */
export function SafeImage({ src, alt = '', className }: SafeImageProps) {
  const [state, setState] = React.useState<'loading' | 'ready' | 'failed'>('loading')
  const [approved, setApproved] = React.useState(false)
  if (!isHttps(src)) return null
  const host = linkHost(src)
  if (!host) return null

  if (!approved && !isTrustedImageHost(host)) {
    return (
      <button
        type="button"
        onClick={() => setApproved(true)}
        className={cn(
          'flex flex-col items-center justify-center gap-1 overflow-hidden border border-border bg-elevated px-2 text-center transition-colors hover:bg-surface-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
          className,
        )}
      >
        <ImageIcon size={20} aria-hidden className="text-text-muted" />
        <span className="type-caption text-text-primary">Load image</span>
        <span className="max-w-full truncate type-caption text-text-muted">from {host}</span>
      </button>
    )
  }

  return (
    <span
      className={cn(
        'relative flex items-center justify-center overflow-hidden bg-elevated',
        className,
      )}
    >
      {state === 'failed' ? (
        <span className="px-2 text-center type-caption text-text-muted">
          {alt || 'Image unavailable'}
        </span>
      ) : (
        // Plain <img>: a remote, model-chosen URL must not go through our image optimiser.
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setState('ready')}
          onError={() => setState('failed')}
          className={cn(
            'absolute inset-0 size-full object-cover transition-opacity duration-200',
            state === 'ready' ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}
    </span>
  )
}
