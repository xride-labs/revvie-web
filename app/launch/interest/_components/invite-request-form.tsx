'use client'

import { useActionState, useEffect, useRef } from 'react'
import Link from 'next/link'

import { ApkDownloadView } from '@/components/patterns/apk-download-view'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldMessage, FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { INVITE_MAILTO, SITE } from '@/config/site'
import type { ApkManifest } from '@/lib/apk-manifest'
import { cn } from '@/lib/utils'
import {
  BIKE_OPTIONS,
  REASON_OPTIONS,
  ROLE_OPTIONS,
  type InviteRequestState,
} from '../../_lib/invite-form'
import { submitInviteRequest } from '../actions'

const INITIAL: InviteRequestState = { status: 'idle' }

export function InviteRequestForm({ manifest }: { manifest: ApkManifest | null }) {
  const [state, action, pending] = useActionState(submitInviteRequest, INITIAL)
  const formRef = useRef<HTMLFormElement>(null)
  const doneRef = useRef<HTMLHeadingElement>(null)

  const fieldErrors = state.status === 'error' ? (state.fieldErrors ?? {}) : {}
  const values = state.status === 'error' ? (state.values ?? {}) : {}

  // After a failed submit, move focus to the first field that needs attention.
  useEffect(() => {
    if (state.status === 'success') {
      doneRef.current?.focus()
      return
    }
    if (state.status !== 'error') return
    const errors = state.fieldErrors ?? {}
    const first = (['email', 'role', 'reason', 'bike', 'notes'] as const).find(
      (k) => errors[k],
    )
    if (!first) return
    const el = formRef.current?.querySelector<HTMLElement>(
      first === 'role' ? 'input[name="role"]' : `#invite-${first}`,
    )
    el?.focus()
  }, [state])

  if (state.status === 'success') {
    return (
      <div className="flex flex-col gap-4 animate-rv-enter motion-reduce:animate-none">
        <p className="type-eyebrow">Request received</p>
        <h2
          ref={doneRef}
          tabIndex={-1}
          className="type-display-sm text-text-primary focus-visible:outline-none"
        >
          You&apos;re on the list
        </h2>
        <p className="type-body text-text-secondary">
          We&apos;ll write to{' '}
          <span className="font-medium break-all text-text-primary">{state.email}</span>{' '}
          when there is a place for you in the beta. Sign in to the app with that same
          address.
        </p>
        {manifest && (
          <div className="flex flex-col gap-3 border-t border-border pt-5">
            <p className="type-body-dense text-text-secondary">
              You can install the Android app now; signing in works once your invite
              arrives.
            </p>
            <ApkDownloadView manifest={manifest} hideInvite />
          </div>
        )}
      </div>
    )
  }

  return (
    <form
      ref={formRef}
      action={action}
      noValidate
      className="flex flex-col gap-5"
      aria-describedby={state.status === 'error' ? 'invite-form-error' : undefined}
    >
      {state.status === 'error' && (
        <Alert variant="destructive" id="invite-form-error">
          <AlertDescription>
            {state.message}
            {!state.fieldErrors && (
              <>
                {' '}
                <a
                  href={INVITE_MAILTO}
                  className="font-medium underline underline-offset-4"
                >
                  Email us instead
                </a>
              </>
            )}
          </AlertDescription>
        </Alert>
      )}

      <FormField
        label="Email"
        error={fieldErrors.email}
        hint="Your invite goes to this address. Use the one you will sign in with."
      >
        <Input
          id="invite-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@example.com"
          defaultValue={values.email}
          required
        />
      </FormField>

      <fieldset
        className="flex flex-col gap-[7px]"
        aria-describedby={fieldErrors.role ? 'invite-role-message' : undefined}
      >
        <legend className="mb-[7px] font-display text-xs font-semibold tracking-[0.4px] text-text-secondary">
          Who are you?
        </legend>
        <div className="flex flex-col divide-y divide-hairline rounded-sm border border-border bg-elevated">
          {ROLE_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className="flex min-h-12 cursor-pointer items-center gap-3 px-3.5 type-body text-text-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-[-2px] has-[:focus-visible]:outline-brand-primary"
            >
              <input
                type="radio"
                name="role"
                value={opt.value}
                defaultChecked={values.role === opt.value}
                className="size-[18px] shrink-0 accent-brand-primary-fill focus-visible:outline-none"
              />
              {opt.label}
            </label>
          ))}
        </div>
        {fieldErrors.role && (
          <FieldMessage id="invite-role-message" error>
            {fieldErrors.role}
          </FieldMessage>
        )}
      </fieldset>

      {/* Keyed on the echoed answer: React resets the form after the action, and Radix
          Select answers a reset with the value it was mounted with. */}
      <ChoiceField
        key={`reason:${values.reason ?? ''}`}
        name="reason"
        label="What would you use Revvie for most?"
        placeholder="Choose one"
        options={REASON_OPTIONS}
        defaultValue={values.reason}
        error={fieldErrors.reason}
      />

      <ChoiceField
        key={`bike:${values.bike ?? ''}`}
        name="bike"
        label="What do you ride?"
        placeholder="Choose one"
        options={BIKE_OPTIONS}
        defaultValue={values.bike}
        error={fieldErrors.bike}
      />

      <FormField
        label="Anything we should know?"
        optional
        error={fieldErrors.notes}
        hint="Your club or brand name helps us set you up."
      >
        <Textarea
          id="invite-notes"
          name="notes"
          maxLength={1000}
          rows={3}
          defaultValue={values.notes}
        />
      </FormField>

      {/* Honeypot for bots: hidden from people and assistive tech. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Company website
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex flex-col gap-3">
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={pending}
          loadingText="Sending…"
        >
          Request an invite
        </Button>
        <p className="type-caption text-text-muted">
          We only use your answers to plan the beta and to send your invite. See the{' '}
          <Link
            href="/privacy"
            className="underline underline-offset-4 hover:text-text-primary"
          >
            privacy policy
          </Link>
          . Prefer email? Write to{' '}
          <a
            href={INVITE_MAILTO}
            className="underline underline-offset-4 hover:text-text-primary"
          >
            {SITE.contactEmail}
          </a>
          .
        </p>
      </div>
    </form>
  )
}

function ChoiceField({
  name,
  label,
  placeholder,
  options,
  defaultValue,
  error,
}: {
  name: string
  label: string
  placeholder: string
  options: readonly string[]
  defaultValue?: string
  error?: string
}) {
  const id = `invite-${name}`
  const messageId = `${id}-message`
  return (
    <div className="flex flex-col gap-[7px]">
      <Label htmlFor={id}>
        {label}
        <span className="font-sans font-normal text-text-muted">(optional)</span>
      </Label>
      <Select name={name} defaultValue={defaultValue || undefined}>
        <SelectTrigger
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? messageId : undefined}
          className={cn('w-full')}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt} value={opt}>
              {opt}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && (
        <FieldMessage id={messageId} error>
          {error}
        </FieldMessage>
      )}
    </div>
  )
}
