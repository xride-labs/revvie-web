import { describe, expect, it } from 'vitest'

import {
  EmailOtpError,
  classifyEmailOtpError,
  emailOtpErrorField,
  normaliseOtpInput,
  toEmailOtpError,
} from './email-otp'

describe('classifyEmailOtpError', () => {
  it('passes the backend disposable-email message through, on the email field', () => {
    const err = classifyEmailOtpError(400, {
      code: 'DISPOSABLE_EMAIL',
      message: 'Please use a permanent email address.',
    })
    expect(err.kind).toBe('disposable')
    expect(err.message).toBe('Please use a permanent email address.')
    expect(emailOtpErrorField(err)).toBe('email')
  })

  it('maps EMAIL_UNREACHABLE, with a fallback when the body has no message', () => {
    const err = classifyEmailOtpError(400, { code: 'EMAIL_UNREACHABLE' })
    expect(err.kind).toBe('unreachable')
    expect(err.message).toMatch(/doesn't look reachable/)
  })

  it.each([
    ['INVALID_OTP', 'invalid-code'],
    ['OTP_EXPIRED', 'expired-code'],
    ['TOO_MANY_ATTEMPTS', 'too-many-attempts'],
  ] as const)('maps %s to a code-field error with our own copy', (code, kind) => {
    const err = classifyEmailOtpError(400, { code, message: 'Invalid OTP' })
    expect(err.kind).toBe(kind)
    expect(err.message).not.toBe('Invalid OTP')
    expect(emailOtpErrorField(err)).toBe('code')
  })

  it('maps a bare 429 to rate-limited', () => {
    expect(classifyEmailOtpError(429, null).kind).toBe('rate-limited')
  })

  it('falls back to unknown without leaking raw backend text', () => {
    const err = classifyEmailOtpError(500, { message: 'PrismaClientKnownRequestError' })
    expect(err.kind).toBe('unknown')
    expect(err.message).not.toContain('Prisma')
  })
})

describe('helpers', () => {
  it('normalises pasted codes', () => {
    expect(normaliseOtpInput('123 456')).toBe('123456')
    expect(normaliseOtpInput('12-34-56-78')).toBe('123456')
    expect(normaliseOtpInput('abc')).toBe('')
  })

  it('wraps unknown throws', () => {
    expect(toEmailOtpError(new Error('x'))).toBeInstanceOf(EmailOtpError)
    expect(toEmailOtpError(new Error('x')).kind).toBe('unknown')
  })
})
