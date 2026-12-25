'use client'

import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { normaliseOtpInput } from '../_lib/email-otp'

/** Seconds before "Send a new code" is allowed again (avoids hammering the rate limiter). */
export const RESEND_COOLDOWN_SECONDS = 30

/**
 * Step 2: the 6-digit code. One input (not six boxes): it works with paste, the browser's
 * one-time-code autofill and screen readers. Submits by itself once 6 digits are in.
 */
export function OtpVerifyForm({
  inputRef,
  email,
  error,
  isLoading,
  isResending,
  resendNonce,
  onChangeEmail,
  onResend,
  onVerify,
  onCodeChange,
}: {
  inputRef?: React.Ref<HTMLInputElement>
  email: string
  error: string | null
  isLoading: boolean
  isResending: boolean
  /** Changes every time a code is (re)sent; restarts the resend cooldown. */
  resendNonce: number
  onChangeEmail: () => void
  onResend: () => void
  onVerify: (code: string) => void
  onCodeChange?: () => void
}) {
  const [code, setCode] = useState('')
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS)

  // Restart the cooldown whenever a new code goes out.
  useEffect(() => {
    // Resetting local timer state when the parent reports a new send is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCooldown(RESEND_COOLDOWN_SECONDS)
    setCode('')
    const timer = window.setInterval(() => {
      setCooldown((s) => (s <= 1 ? 0 : s - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendNonce])

  const submit = (value: string) => {
    if (value.length === 6 && !isLoading) onVerify(value)
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4 animate-rv-enter motion-reduce:animate-none"
      onSubmit={(e) => {
        e.preventDefault()
        submit(code)
      }}
    >
      <p className="type-body-dense text-text-secondary">
        We sent a 6-digit code to{' '}
        <span className="font-medium break-all text-text-primary">{email}</span>. It can
        take a minute to arrive; check your spam folder too.
      </p>

      <FormField label="Sign-in code" error={error ?? undefined}>
        <Input
          ref={inputRef}
          id="login-code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          placeholder="000000"
          value={code}
          onChange={(e) => {
            const next = normaliseOtpInput(e.target.value)
            setCode(next)
            onCodeChange?.()
            if (next.length === 6 && next !== code) submit(next)
          }}
          disabled={isLoading}
          className="font-display text-xl font-bold tracking-[0.4em] tabular-nums placeholder:tracking-[0.4em]"
        />
      </FormField>

      <Button
        type="submit"
        fullWidth
        loading={isLoading}
        loadingText="Checking code…"
        disabled={code.length < 6}
      >
        Verify and sign in
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <Button
          type="button"
          variant="link"
          className="hit-area"
          onClick={onChangeEmail}
          disabled={isLoading}
        >
          Use a different email
        </Button>
        <Button
          type="button"
          variant="link"
          className="hit-area tabular-nums"
          onClick={onResend}
          disabled={isLoading || isResending || cooldown > 0}
        >
          {isResending
            ? 'Sending…'
            : cooldown > 0
              ? `Send a new code in ${cooldown}s`
              : 'Send a new code'}
        </Button>
      </div>
    </form>
  )
}
