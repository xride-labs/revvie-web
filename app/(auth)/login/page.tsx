'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { Logo } from '@/components/patterns/logo'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { DOWNLOAD_HREF, INVITE_REQUEST_HREF } from '@/config/site'
import {
  signIn as betterAuthSignIn,
  refreshSession,
  useSession,
  resolveAuthCallbackURL,
} from '@/lib/auth-client'
import { AuthHero } from './_components/auth-hero'
import { GoogleSignInButton } from './_components/google-signin-button'
import { OtpRequestForm } from './_components/otp-request-form'
import { OtpVerifyForm } from './_components/otp-verify-form'
import {
  emailOtpErrorField,
  requestEmailOtp,
  toEmailOtpError,
  verifyEmailOtp,
} from './_lib/email-otp'
import { continueHref, readNextFromLocation } from './_lib/routing'
import { useOAuthError } from './_lib/use-oauth-error'

type Step = 'request' | 'verify'

/** Light client-side check so obvious typos don't cost a round trip. */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Console sign-in (club managers, brand owners, the Revvie team). Passwordless: an email code
 * or Google. After sign-in everyone goes through /continue, which routes by role; riders
 * without a console role see the "Revvie for riders lives in the app" screen there.
 */
export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('request')
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [codeError, setCodeError] = useState<string | null>(null)
  const [pending, setPending] = useState<'send' | 'resend' | 'verify' | 'google' | null>(
    null,
  )
  const [sendCount, setSendCount] = useState(0)
  const [next, setNext] = useState<string | null>(null)
  const [oauthError, clearOAuthError] = useOAuthError()
  const [googleError, setGoogleError] = useState<string | null>(null)
  const [status, setStatus] = useState('')

  const emailRef = useRef<HTMLInputElement>(null)
  const codeRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // `?next=` is read once from the URL (no Suspense boundary needed for useSearchParams).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNext(readNextFromLocation())
  }, [])

  // The proxy lets `/login?next=` through even with a session cookie, because a dead cookie
  // would bounce between here and `next` for good. A live session goes straight on.
  const { data: session } = useSession()
  const signedIn = !!session?.user
  useEffect(() => {
    if (signedIn && step === 'request' && pending === null) {
      router.replace(continueHref(readNextFromLocation()))
    }
  }, [signedIn, step, pending, router])

  // Move focus to the field of the step that just appeared.
  useEffect(() => {
    const el = step === 'verify' ? codeRef.current : emailRef.current
    el?.focus()
  }, [step])

  const sendCode = async (mode: 'send' | 'resend') => {
    const value = email.trim()
    if (!EMAIL_SHAPE.test(value)) {
      setEmailError('Enter a valid email address, like name@example.com.')
      emailRef.current?.focus()
      return
    }
    clearOAuthError()
    setEmailError(null)
    setCodeError(null)
    setPending(mode)
    try {
      await requestEmailOtp(value)
      setSendCount((n) => n + 1)
      setStep('verify')
      setStatus(`Code sent to ${value}.`)
    } catch (caught) {
      const error = toEmailOtpError(caught)
      if (mode === 'resend') {
        setCodeError(error.message)
      } else {
        setEmailError(error.message)
        emailRef.current?.focus()
      }
    } finally {
      setPending(null)
    }
  }

  const verify = async (code: string) => {
    setCodeError(null)
    setPending('verify')
    try {
      await verifyEmailOtp(email, code)
      refreshSession()
      setStatus('Signed in. Opening your console.')
      router.replace(continueHref(next))
    } catch (caught) {
      const error = toEmailOtpError(caught)
      if (emailOtpErrorField(error) === 'email') {
        setStep('request')
        setEmailError(error.message)
      } else {
        setCodeError(error.message)
        codeRef.current?.focus()
      }
      setPending(null)
    }
  }

  const signInWithGoogle = async () => {
    clearOAuthError()
    setPending('google')
    try {
      const result = await betterAuthSignIn.social({
        provider: 'google',
        callbackURL: resolveAuthCallbackURL(continueHref(next)),
        errorCallbackURL: resolveAuthCallbackURL(
          next ? `/login?next=${encodeURIComponent(next)}` : '/login',
        ),
      })
      if (result && typeof result === 'object' && 'error' in result && result.error) {
        throw result.error
      }
      // On success the browser navigates to Google; leave the button busy.
    } catch {
      setPending(null)
      setGoogleError("Couldn't open Google sign-in. Try again, or use an email code.")
    }
  }

  const topError = googleError ?? oauthError
  const busy = pending !== null

  return (
    <div className="grid min-h-dvh grid-cols-1 bg-canvas lg:grid-cols-2">
      <AuthHero />

      <main
        id="main"
        className="flex min-h-dvh flex-col px-4 py-6 sm:px-8 lg:px-12 xl:px-16"
      >
        <div className="lg:hidden">
          <Logo href="/" size={32} priority />
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">
            <h1 className="type-display-lg text-text-primary">
              {step === 'verify' ? 'Check your email' : 'Sign in to Revvie'}
            </h1>
            <p className="mt-2 type-body text-text-secondary">
              {step === 'verify'
                ? 'Enter the code to finish signing in.'
                : next === '/delete-account'
                  ? 'Sign in to the account you want to delete.'
                  : 'For club managers, brand owners and the Revvie team.'}
            </p>

            <p className="sr-only" role="status" aria-live="polite">
              {status}
            </p>

            {topError && (
              <Alert variant="destructive" className="mt-6">
                <AlertDescription>{topError}</AlertDescription>
              </Alert>
            )}

            <div className="mt-8 flex flex-col gap-5">
              {step === 'request' && (
                <>
                  <GoogleSignInButton
                    onClick={() => {
                      setGoogleError(null)
                      void signInWithGoogle()
                    }}
                    loading={pending === 'google'}
                    disabled={busy && pending !== 'google'}
                  />
                  <div className="flex items-center gap-3" aria-hidden>
                    <span className="h-px flex-1 bg-border" />
                    <span className="type-caption text-text-muted">
                      or with an email code
                    </span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                  <OtpRequestForm
                    inputRef={emailRef}
                    email={email}
                    onEmailChange={(value) => {
                      setEmail(value)
                      if (emailError) setEmailError(null)
                    }}
                    error={emailError}
                    isLoading={pending === 'send'}
                    disabled={busy && pending !== 'send'}
                    onSubmit={() => void sendCode('send')}
                  />
                </>
              )}

              {step === 'verify' && (
                <OtpVerifyForm
                  inputRef={codeRef}
                  email={email.trim()}
                  error={codeError}
                  isLoading={pending === 'verify'}
                  isResending={pending === 'resend'}
                  resendNonce={sendCount}
                  onChangeEmail={() => {
                    setCodeError(null)
                    setStatus('')
                    setStep('request')
                  }}
                  onResend={() => void sendCode('resend')}
                  onVerify={(code) => void verify(code)}
                  onCodeChange={() => codeError && setCodeError(null)}
                />
              )}
            </div>

            <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 type-body-dense text-text-secondary">
              <p>
                Riding with Revvie? Rides, live tracking and your garage are in the{' '}
                <Link
                  href={DOWNLOAD_HREF}
                  className="text-brand-primary-text underline-offset-4 hover:underline"
                >
                  Android app
                </Link>
                .
              </p>
              <p>
                New to Revvie? It is invite only during the beta.{' '}
                <Link
                  href={INVITE_REQUEST_HREF}
                  className="text-brand-primary-text underline-offset-4 hover:underline"
                >
                  Request an invite
                </Link>
                .
              </p>
            </div>
          </div>
        </div>

        <p className="type-caption text-text-muted">
          By signing in you agree to the{' '}
          <Link
            href="/terms"
            className="underline underline-offset-4 hover:text-text-primary"
          >
            Terms
          </Link>{' '}
          and{' '}
          <Link
            href="/privacy"
            className="underline underline-offset-4 hover:text-text-primary"
          >
            Privacy policy
          </Link>
          .
        </p>
      </main>
    </div>
  )
}
