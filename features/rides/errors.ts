import { describeError } from '@/components/patterns'
import type { SerializedGatewayError } from '@/core/http/errors'

/** The backend's message when it is specific (4xx), else the fallback. For toasts. */
export function mutationErrorMessage(error: unknown, fallback: string): string {
  const { message, status } = describeError(error)
  // "Validation failed for body" tells the rider nothing; the field's own message does.
  const raw = error as Partial<SerializedGatewayError> | null
  if (raw?.message?.startsWith('Validation failed')) {
    const fields = raw.fieldErrors
    return Object.values(fields ?? {})[0]?.[0] ?? fallback
  }
  if (message && status !== undefined && status >= 400 && status < 500) return message
  if (error instanceof Error && error.message) return error.message
  return fallback
}
