'use client'

import * as React from 'react'
import { ShareNetworkIcon as Share2 } from '@phosphor-icons/react'

import { Button, type ButtonProps } from '@/components/ui/button'
import { toast } from '@/components/ui/sonner'
import { copyToClipboard } from './copy-button'

/**
 * Real share: Web Share API where available (mobile browsers), otherwise copies the link and
 * says so. Pass an absolute URL or a path (made absolute against the current origin). Use the
 * short share routes: /c/:id club, /r/:id ride, /m/:id listing, /u/:id rider, /b/:id business.
 */
export interface ShareButtonProps extends Omit<ButtonProps, 'onClick'> {
  url: string
  title?: string
  text?: string
  /** Visible label; omit for icon-only (aria-label "Share"). */
  label?: React.ReactNode
}

export function ShareButton({
  url,
  title,
  text,
  label,
  variant = 'secondary',
  size,
  ...props
}: ShareButtonProps) {
  const share = async () => {
    const absolute = new URL(url, window.location.origin).toString()
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ url: absolute, title, text })
        return
      } catch (err) {
        // User cancelled the share sheet: do nothing. Any other failure falls back to copy.
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    const ok = await copyToClipboard(absolute)
    if (ok) toast.success('Link copied')
    else toast.error("Couldn't copy the link. Copy it from the address bar instead.")
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size ?? (label ? 'sm' : 'icon')}
      aria-label={label ? undefined : 'Share'}
      onClick={share}
      {...props}
    >
      <Share2 />
      {label}
    </Button>
  )
}
