'use client'

import * as React from 'react'
import { CheckIcon as Check, CopyIcon as Copy } from '@phosphor-icons/react'

import { Button, type ButtonProps } from '@/components/ui/button'
import { toast } from '@/components/ui/sonner'
import { cn } from '@/lib/utils'

/** Copies `value` to the clipboard and confirms inline (and with a toast on failure). */
export interface CopyButtonProps extends Omit<ButtonProps, 'onClick' | 'value'> {
  value: string
  /** Visible label. Omit for an icon-only button (then `aria-label` is "Copy <what>"). */
  label?: React.ReactNode
  /** What is being copied, for the accessible name: "link", "reference", "code". */
  what?: string
  onCopied?: () => void
}

export async function copyToClipboard(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const el = document.createElement('textarea')
    el.value = value
    el.setAttribute('readonly', '')
    el.style.position = 'fixed'
    el.style.opacity = '0'
    document.body.appendChild(el)
    el.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(el)
    return ok
  } catch {
    return false
  }
}

export function CopyButton({
  value,
  label,
  what = 'to clipboard',
  onCopied,
  variant = 'ghost',
  size,
  className,
  ...props
}: CopyButtonProps) {
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(t)
  }, [copied])

  const iconOnly = !label
  return (
    <Button
      type="button"
      variant={variant}
      size={size ?? (iconOnly ? 'icon-sm' : 'sm')}
      aria-label={iconOnly ? (copied ? 'Copied' : `Copy ${what}`) : undefined}
      className={cn('text-text-secondary hover:text-text-primary', className)}
      onClick={async () => {
        const ok = await copyToClipboard(value)
        if (ok) {
          setCopied(true)
          onCopied?.()
        } else {
          toast.error("Couldn't copy. Select the text and copy it manually.")
        }
      }}
      {...props}
    >
      {copied ? (
        <Check className="size-4 text-success-text" />
      ) : (
        <Copy className="size-4" />
      )}
      {label && <span>{copied ? 'Copied' : label}</span>}
      <span className="sr-only" aria-live="polite">
        {copied ? 'Copied' : ''}
      </span>
    </Button>
  )
}
