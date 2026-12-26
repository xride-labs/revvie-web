/**
 * Passwordless email sign-in through the Better Auth emailOTP plugin on the backend.
 *
 * Same endpoints as `lib/server/auth` (sendEmailOtp / signInWithEmailOtp), but these keep the
 * backend's error `code` so the form can show the right message inline next to the right field:
 * - DISPOSABLE_EMAIL / EMAIL_UNREACHABLE (backend lib/disposableEmail.ts, auth `hooks.before`)
 * - INVALID_OTP / OTP_EXPIRED / TOO_MANY_ATTEMPTS (Better Auth emailOTP plugin)
 * - HTTP 429 from Better Auth's rate limiter
 */

export type EmailOtpErrorKind =
  | 'disposable'
  | 'unreachable'
  | 'invalid-code'
  | 'expired-code'
  | 'too-many-attempts'
  | 'rate-limited'
  | 'network'
  | 'unknown'

/** Which input the message belongs under. */
export type EmailOtpErrorField = 'email' | 'code'

export class EmailOtpError extends Error {
  readonly kind: EmailOtpErrorKind
  readonly code?: string
  readonly status?: number

  constructor(
    kind: EmailOtpErrorKind,
    message: string,
    opts: { code?: string; status?: number } = {},
  ) {
    super(message)
    this.name = 'EmailOtpError'
    this.kind = kind
    this.code = opts.code
    this.status = opts.status
  }
}

const FALLBACK_MESSAGES: Record<EmailOtpErrorKind, string> = {
  disposable:
    'Please use a permanent email address. Disposable or temporary email addresses are not allowed.',
  unreachable: "That email address doesn't look reachable. Check for typos.",
  'invalid-code':
    "That code isn't right. Check the latest email from Revvie and try again.",
  'expired-code': 'That code has expired. Send a new one.',
  'too-many-attempts': 'Too many wrong codes. Send a new code and try again.',
  'rate-limited': 'Too many attempts. Wait a minute, then try again.',
  network: "Couldn't reach Revvie. Check your connection and try again.",
  unknown: "Couldn't sign you in. Try again in a moment.",
}

/** Messages the backend writes for people (shown as-is when the backend sends them). */
const SHOW_BACKEND_MESSAGE: ReadonlySet<EmailOtpErrorKind> = new Set([
  'disposable',
  'unreachable',
])

export function classifyEmailOtpError(
  status: number,
  body: { code?: unknown; message?: unknown } | null | undefined,
): EmailOtpError {
  const code = typeof body?.code === 'string' ? body.code : undefined
  const backendMessage =
    typeof body?.message === 'string' && body.message.trim()
      ? body.message.trim()
      : undefined

  let kind: EmailOtpErrorKind
  if (code === 'DISPOSABLE_EMAIL') kind = 'disposable'
  else if (code === 'EMAIL_UNREACHABLE') kind = 'unreachable'
  else if (code === 'INVALID_OTP') kind = 'invalid-code'
  else if (code === 'OTP_EXPIRED') kind = 'expired-code'
  else if (code === 'TOO_MANY_ATTEMPTS') kind = 'too-many-attempts'
  else if (status === 429) kind = 'rate-limited'
  else kind = 'unknown'

  const message =
    SHOW_BACKEND_MESSAGE.has(kind) && backendMessage
      ? backendMessage
      : FALLBACK_MESSAGES[kind]
  return new EmailOtpError(kind, message, { code, status })
}

export function emailOtpErrorField(error: EmailOtpError): EmailOtpErrorField {
  return error.kind === 'invalid-code' ||
    error.kind === 'expired-code' ||
    error.kind === 'too-many-attempts'
    ? 'code'
    : 'email'
}

/** Normalises anything thrown by the helpers below into an EmailOtpError. */
export function toEmailOtpError(error: unknown): EmailOtpError {
  if (error instanceof EmailOtpError) return error
  return new EmailOtpError('unknown', FALLBACK_MESSAGES.unknown)
}

function authBaseUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
  return apiUrl.replace(/\/+$/, '').replace(/\/api\/?$/, '') + '/api/auth'
}

async function postAuth(path: string, body: Record<string, string>): Promise<void> {
  let res: Response
  try {
    res = await fetch(`${authBaseUrl()}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    })
  } catch {
    throw new EmailOtpError('network', FALLBACK_MESSAGES.network)
  }
  if (res.ok) return
  const data = (await res.json().catch(() => null)) as {
    code?: unknown
    message?: unknown
  } | null
  throw classifyEmailOtpError(res.status, data)
}

/** Emails a 6-digit sign-in code. New addresses get an account on first sign-in. */
export function requestEmailOtp(email: string): Promise<void> {
  return postAuth('/email-otp/send-verification-otp', {
    email: email.trim(),
    type: 'sign-in',
  })
}

/** Signs in with the code; sets the session cookie on success. */
export function verifyEmailOtp(email: string, otp: string): Promise<void> {
  return postAuth('/sign-in/email-otp', { email: email.trim(), otp })
}

/** Keeps only digits, max 6 (paste "123 456" or "123-456" works). */
export function normaliseOtpInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 6)
}
