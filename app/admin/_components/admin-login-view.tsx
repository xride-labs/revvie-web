'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { GoogleLogoIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { fieldBase } from '@/components/ui/field-styles'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/sonner'
import { Logo } from '@/components/patterns/logo'
import { CONTACT_MAILTO } from '@/config/site'
import { isConsoleAdmin } from '@/features/admin/access'
import { useLazyGetMyProfileQuery } from '@/features/user/api'
import {
  refreshSession,
  resolveAuthCallbackURL,
  signIn as betterAuthSignIn,
} from '@/lib/auth-client'
import { sendEmailOtp, signInWithEmailOtp } from '@/lib/server/auth'
import { cn } from '@/lib/utils'

type Step = 'request' | 'verify'
const CODE_LENGTH = 6

/**
 * Admin sign-in: email code or Google. Calm, no claims we can't back up (no "audit
 * streams", no clearance levels). After sign-in the server layout decides access; an
 * account without Admin/Co-admin sees the no-access screen there.
 */
export function AdminLoginView() {
  const router = useRouter()
  const [fetchMe] = useLazyGetMyProfileQuery()
  const [step, setStep] = useState<Step>('request')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState<'send' | 'verify' | 'google' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const address = email.trim()
    if (!address) return
    setBusy('send')
    setError(null)
    try {
      await sendEmailOtp(address)
      setStep('verify')
      toast.success('Code sent', { description: `Check ${address} for a 6-digit code.` })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t send the code. Check the address.')
    } finally {
      setBusy(null)
    }
  }

  const verify = async (code: string) => {
    setBusy('verify')
    setError(null)
    try {
      await signInWithEmailOtp(email.trim(), code)
      // The club console and brand portal read the client's session store, not the server's.
      refreshSession()
      const me = await fetchMe()
        .unwrap()
        .catch(() => null)
      if (!isConsoleAdmin(me?.user?.roles)) {
        toast.error('This account can’t open the admin console')
      }
      // The server layout re-reads the session and shows the console or the no-access screen.
      router.replace('/admin')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That code is wrong or has expired.')
      setBusy(null)
    }
  }

  const google = async () => {
    setBusy('google')
    setError(null)
    try {
      await betterAuthSignIn.social({
        provider: 'google',
        callbackURL: resolveAuthCallbackURL('/admin'),
        errorCallbackURL: resolveAuthCallbackURL('/admin'),
      })
    } catch {
      setError('Couldn’t start Google sign-in. Try again or use an email code.')
      setBusy(null)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-text-primary">
      <header className="flex h-14 items-center border-b border-border px-4 sm:px-6">
        <Logo href="/" caption="Admin" />
      </header>
      <main id="main" className="flex flex-1 items-start justify-center px-4 py-12 sm:items-center">
        <div className="w-full max-w-sm">
          <h1 className="type-display-sm text-text-primary">
            {step === 'verify' ? 'Enter your code' : 'Sign in to the admin console'}
          </h1>
          <p className="mt-2 type-body-dense text-text-secondary">
            {step === 'verify'
              ? `We sent a 6-digit code to ${email.trim()}.`
              : 'For Revvie Admins and Co-admins. There is no sign-up here.'}
          </p>

          <div className="mt-6 flex flex-col gap-4 rounded-lg border border-border bg-surface p-5">
            {error && (
              <p role="alert" className="type-body-dense text-error-text">
                {error}
              </p>
            )}

            {step === 'request' ? (
              <>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={google}
                  loading={busy === 'google'}
                  disabled={busy !== null}
                >
                  <GoogleLogoIcon size={18} weight="bold" aria-hidden />
                  Continue with Google
                </Button>
                <div className="flex items-center gap-3" aria-hidden>
                  <span className="h-px flex-1 bg-border" />
                  <span className="type-caption text-text-muted">or with an email code</span>
                  <span className="h-px flex-1 bg-border" />
                </div>
                <form onSubmit={sendCode} className="flex flex-col gap-4" noValidate>
                  <FormField label="Work email">
                    <Input
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={busy !== null}
                    />
                  </FormField>
                  <Button
                    type="submit"
                    fullWidth
                    loading={busy === 'send'}
                    loadingText="Sending code"
                    disabled={!email.trim() || (busy !== null && busy !== 'send')}
                  >
                    Send code
                  </Button>
                </form>
              </>
            ) : (
              <CodeForm
                busy={busy === 'verify'}
                onSubmit={verify}
                onResend={() => void sendCode()}
                resending={busy === 'send'}
                onChangeEmail={() => {
                  setStep('request')
                  setError(null)
                }}
              />
            )}
          </div>

          <p className="mt-6 type-caption text-text-muted">
            Need access? Ask a super admin, or write to{' '}
            <a
              href={CONTACT_MAILTO}
              className="text-brand-primary-text underline-offset-4 hover:underline"
            >
              hello@xride-labs.in
            </a>
            .
          </p>
        </div>
      </main>
    </div>
  )
}

function CodeForm({
  busy,
  resending,
  onSubmit,
  onResend,
  onChangeEmail,
}: {
  busy: boolean
  resending: boolean
  onSubmit: (code: string) => void
  onResend: () => void
  onChangeEmail: () => void
}) {
  const [digits, setDigits] = useState<string[]>(() => Array(CODE_LENGTH).fill(''))
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const code = digits.join('')

  useEffect(() => {
    refs.current[0]?.focus()
  }, [])

  const setAt = (i: number, raw: string) => {
    const d = raw.replace(/\D/g, '').slice(-1)
    setDigits((prev) => prev.map((v, j) => (j === i ? d : v)))
    if (d && i < CODE_LENGTH - 1) refs.current[i + 1]?.focus()
  }

  const onPaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH)
    if (!pasted) return
    e.preventDefault()
    setDigits(Array.from({ length: CODE_LENGTH }, (_, i) => pasted[i] ?? ''))
    refs.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus()
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (code.length === CODE_LENGTH) onSubmit(code)
      }}
    >
      <fieldset className="flex flex-col gap-[7px]">
        <legend className="mb-[7px] font-display text-xs font-semibold tracking-[0.4px] text-text-secondary">
          6-digit code
        </legend>
        <div className="flex justify-between gap-2" onPaste={onPaste}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                refs.current[i] = el
              }}
              value={d}
              onChange={(e) => setAt(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus()
              }}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              maxLength={1}
              aria-label={`Digit ${i + 1} of ${CODE_LENGTH}`}
              disabled={busy}
              className={cn(
                fieldBase,
                'h-12 px-0 text-center font-display text-xl font-bold tabular-nums',
              )}
            />
          ))}
        </div>
      </fieldset>
      <Button
        type="submit"
        fullWidth
        loading={busy}
        loadingText="Checking code"
        disabled={code.length < CODE_LENGTH}
      >
        Sign in
      </Button>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="link" size="xs" onClick={onChangeEmail} disabled={busy}>
          Use a different email
        </Button>
        <Button
          type="button"
          variant="link"
          size="xs"
          onClick={onResend}
          loading={resending}
          disabled={busy}
        >
          Send a new code
        </Button>
      </div>
    </form>
  )
}
