'use client'

import * as React from 'react'

import { SectionHeader } from '@/components/patterns'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { useValidateTicketMutation } from '@/features/events/api'
import type { ValidateTicketResult } from '@/features/events/schemas'
import { formatTime } from '@/features/rides/format'
import { mutationErrorMessage } from '@/features/rides/errors'

type Outcome =
  | { kind: 'valid'; result: ValidateTicketResult; code: string }
  | { kind: 'used'; result: ValidateTicketResult; code: string }
  | { kind: 'error'; message: string; code: string }

/**
 * Gate check-in by ticket code (`POST /events/:id/validate-ticket`). Codes are typed or pasted
 * (riders find theirs in the booking email or on their tickets page). There is no camera
 * scanner on the web; the Revvie app handles scanning.
 */
export function CheckInPanel({ eventId, disabled }: { eventId: string; disabled?: boolean }) {
  const [code, setCode] = React.useState('')
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [validate, { isLoading }] = useValidateTicketMutation()
  const inputRef = React.useRef<HTMLInputElement>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const ticketCode = code.trim().toUpperCase()
    if (ticketCode.length < 4) return
    try {
      const result = await validate({ eventId, ticketCode }).unwrap()
      setOutcome(
        result.alreadyUsed
          ? { kind: 'used', result, code: ticketCode }
          : { kind: 'valid', result, code: ticketCode },
      )
      setCode('')
    } catch (err) {
      setOutcome({
        kind: 'error',
        code: ticketCode,
        message: mutationErrorMessage(err, "Couldn't check this code. Try again."),
      })
    } finally {
      inputRef.current?.focus()
    }
  }

  const attendee = outcome && outcome.kind !== 'error' ? outcome.result.attendee : null
  const tier = outcome && outcome.kind !== 'error' ? outcome.result.ticket?.tier?.name : null

  return (
    <section aria-labelledby="event-check-in">
      <SectionHeader
        id="event-check-in"
        title="Check in"
        description="Type or paste the code on the rider's pass."
      />
      <Card padding="lg" className="gap-4">
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <FormField label="Ticket code" className="flex-1">
            <Input
              ref={inputRef}
              value={code}
              disabled={disabled}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="TKT-REV-XXXXXXXX-XXXXXXXX"
              className="font-mono uppercase tracking-wide"
              onChange={(e) => setCode(e.target.value)}
            />
          </FormField>
          <Button type="submit" loading={isLoading} disabled={disabled || code.trim().length < 4}>
            Check in
          </Button>
        </form>

        <div aria-live="polite" aria-atomic="true">
          {outcome?.kind === 'valid' && (
            <Alert variant="success">
              <AlertTitle>Valid pass. {attendee?.name ?? 'Rider'} is checked in.</AlertTitle>
              <AlertDescription>
                {[tier, outcome.code].filter(Boolean).join(' · ')}
              </AlertDescription>
            </Alert>
          )}
          {outcome?.kind === 'used' && (
            <Alert variant="warning">
              <AlertTitle>Already checked in</AlertTitle>
              <AlertDescription>
                {[
                  attendee?.name,
                  outcome.result.scannedAt ? `at ${formatTime(outcome.result.scannedAt)}` : null,
                  outcome.code,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </AlertDescription>
            </Alert>
          )}
          {outcome?.kind === 'error' && (
            <Alert variant="destructive">
              <AlertTitle>Not checked in</AlertTitle>
              <AlertDescription>
                {outcome.message} ({outcome.code})
              </AlertDescription>
            </Alert>
          )}
        </div>
      </Card>
    </section>
  )
}
