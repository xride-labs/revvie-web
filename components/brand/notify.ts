'use client'

import { toast } from '@/components/ui/sonner'
import { describeError } from '@/components/patterns'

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
        ? info.message
        : 'Try again in a moment.'
  toast.error(`Couldn't ${what}`, { description })
}

export function toastSuccess(message: string, description?: string) {
  toast.success(message, description ? { description } : undefined)
}
