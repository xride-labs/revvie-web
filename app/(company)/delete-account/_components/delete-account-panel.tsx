'use client'

import { useState } from 'react'
import Link from 'next/link'
import { TrashIcon } from '@phosphor-icons/react'

import { ConfirmDialog } from '@/components/patterns/confirm-dialog'
import { ErrorState } from '@/components/patterns/error-state'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { SITE } from '@/config/site'
import { useDeleteAccountMutation } from '@/features/account/api'
import { useSession } from '@/lib/auth-client'
import { signOutAndReset } from '@/lib/sign-out'

const CONFIRM_WORD = 'DELETE'
const SIGN_IN = '/login?next=/delete-account'

/** "31 December 2026": tells a real account from one just made by signing in with a new email. */
function createdOn(value: unknown): string | null {
  const date = new Date(value as string)
  if (!value || Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/**
 * Self-service deletion for any signed-in rider, without the app. Same endpoint as the console
 * settings (DELETE /account/me); a refusal (club with members, upcoming bookings) is shown in full.
 */
export function DeleteAccountPanel() {
  const { data: session, isPending, error, refetch } = useSession()
  const [deleteAccount, { isLoading }] = useDeleteAccountMutation()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [failure, setFailure] = useState<string | null>(null)
  const user = session?.user

  function setDialog(next: boolean) {
    setOpen(next)
    if (!next) setTyped('')
  }

  async function handleDelete() {
    if (typed !== CONFIRM_WORD) return
    setFailure(null)
    try {
      await deleteAccount().unwrap()
    } catch (caught) {
      setDialog(false)
      setFailure(
        (caught as { message?: string }).message ??
          `Try again, or write to ${SITE.contactEmail}.`,
      )
      return
    }
    await signOutAndReset('/delete-account', 'Your account was deleted')
  }

  if (isPending) {
    return (
      <p role="status" className="text-text-muted">
        Checking whether you are signed in.
      </p>
    )
  }

  if (!user) {
    if (error && error.status !== 401) {
      return (
        <ErrorState
          variant="inline"
          what="check your sign-in"
          error={error}
          onRetry={() => refetch()}
        />
      )
    }
    return (
      <div className="flex flex-col items-start gap-3">
        <p>
          Sign in with the email or Google account you use in the app. The delete button
          appears here.
        </p>
        <Button asChild>
          <Link href={SIGN_IN}>Sign in to delete your account</Link>
        </Button>
      </div>
    )
  }

  const created = createdOn(user.createdAt)

  return (
    <div className="flex flex-col items-start gap-3">
      <p>
        You are signed in as <strong className="break-all">{user.email}</strong>
        {created && `, an account created on ${created}`}. If that is not the account you
        use in the app, switch accounts first.
      </p>
      {failure && (
        <Alert variant="destructive">
          <AlertDescription>
            <strong>Your account was not deleted.</strong> {failure}
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap gap-3">
        <Button variant="destructive-soft" onClick={() => setDialog(true)}>
          <TrashIcon aria-hidden />
          Delete my account
        </Button>
        <Button variant="secondary" onClick={() => void signOutAndReset(SIGN_IN)}>
          Use another account
        </Button>
      </div>
      <ConfirmDialog
        open={open}
        onOpenChange={setDialog}
        destructive
        title="Delete your account?"
        description={`This removes ${user.email} and its data for good, in the app too. There is no way back.`}
        confirmLabel="Delete forever"
        confirmDisabled={typed !== CONFIRM_WORD}
        loading={isLoading}
        onConfirm={handleDelete}
      >
        <FormField label={`Type ${CONFIRM_WORD} to confirm`}>
          <Input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </FormField>
      </ConfirmDialog>
    </div>
  )
}
