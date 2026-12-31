'use client'

import { toast } from '@/components/ui/sonner'
import { describeError } from '@/components/patterns'

/** "Website url: Invalid URL" from the server's per-field messages; "Validation failed" says nothing. */
function fieldMessage(error: unknown): string | undefined {
  const fields = (error as { fieldErrors?: Record<string, string[]> } | null)?.fieldErrors
  const [name, messages] = Object.entries(fields ?? {})[0] ?? []
  if (!name || !messages?.[0]) return undefined
  // `value` is the server's name for the body as a whole.
  if (name === 'value') return messages[0]
  const label = name.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
  return `${label.charAt(0).toUpperCase()}${label.slice(1)}: ${messages[0]}`
}

/**
 * Failure toast in the house style: "Couldn't <what>" plus the server's message when it
 * is safe to show (4xx), else the generic retry hint. Never "!" or emoji.
 */
export function toastFailure(what: string, error: unknown) {
  const info = describeError(error)
  const description =
    info.status === 0
      ? 'Check your connection and try again.'
      : info.message && info.status && info.status < 500
        ? (fieldMessage(error) ?? info.message)
        : 'Try again in a moment.'
  toast.error(`Couldn't ${what}`, { description })
}

export function toastSuccess(message: string, description?: string) {
  toast.success(message, description ? { description } : undefined)
}
