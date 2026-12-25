'use client'

import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'

/** Step 1: the email address. Backend email errors (disposable, unreachable) show inline. */
export function OtpRequestForm({
  inputRef,
  email,
  onEmailChange,
  error,
  isLoading,
  disabled,
  onSubmit,
}: {
  inputRef?: React.Ref<HTMLInputElement>
  email: string
  onEmailChange: (value: string) => void
  error: string | null
  isLoading: boolean
  disabled?: boolean
  onSubmit: () => void
}) {
  return (
    <form
      noValidate
      className="flex flex-col gap-4 animate-rv-enter motion-reduce:animate-none"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <FormField
        label="Email"
        error={error ?? undefined}
        hint="We'll email you a 6-digit sign-in code."
      >
        <Input
          ref={inputRef}
          id="login-email"
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@example.com"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          disabled={isLoading || disabled}
          required
        />
      </FormField>
      <Button
        type="submit"
        fullWidth
        loading={isLoading}
        loadingText="Sending code…"
        disabled={disabled || !email.trim()}
      >
        Send code
      </Button>
    </form>
  )
}
