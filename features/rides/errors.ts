import { describeError } from '@/components/patterns'

/** The backend's message when it is specific (4xx), else the fallback. For toasts. */
export function mutationErrorMessage(error: unknown, fallback: string): string {
  const { message, status } = describeError(error)
  if (message && status !== undefined && status >= 400 && status < 500) return message
  if (error instanceof Error && error.message) return error.message
  return fallback
}
