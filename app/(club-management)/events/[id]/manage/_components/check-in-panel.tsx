'use client'

import * as React from 'react'

import { SectionHeader } from '@/components/patterns'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { formatTime } from '@/features/rides/format'
import { mutationErrorMessage } from '@/features/rides/errors'

import { rupees } from '../_lib/money'
import { useCheckInPassMutation, type GateResult } from '../_lib/money-api'

type Outcome =
  | { kind: 'valid' | 'used' | 'due'; result: GateResult; code: string }
  | { kind: 'error'; message: string; code: string }

/**
 * Gate check-in by ticket code (`POST /events/:id/validate-ticket`). Codes are typed or pasted
 * (riders find theirs in the booking email or on their tickets page). There is no camera
 * scanner on the web; the Revvie app handles scanning.
 */
export function CheckInPanel({ eventId, disabled }: { eventId: string; disabled?: boolean }) {
  const [code, setCode] = React.useState('')
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [collectError, setCollectError] = React.useState<string | null>(null)
  const [checkIn, { isLoading }] = useCheckInPassMutation()
  const inputRef = React.useRef<HTMLInputElement>(null)

  /** A plain check holds an unpaid pass back; `collectCash` records the money and admits. */
  const check = async (ticketCode: string, collectCash?: boolean) => {
    setCollectError(null)
    // Back to the code field for the next rider, except while money is owed: the next thing
    // to press is then "Collected, check in", and a phone keyboard would sit on it.
    let owed = !!collectCash
    try {
      const result = await checkIn({
        eventId,
        ticketCode,
        ...(collectCash ? { collectCash } : {}),
      }).unwrap()
      setOutcome({
        kind: result.paymentDue ? 'due' : result.alreadyUsed ? 'used' : 'valid',
        result,
        code: ticketCode,
      })
      setCode('')
      owed = !!result.paymentDue
    } catch (err) {
      // Keep the unpaid pass on screen, so the host can try again without retyping it.
      if (collectCash) {
        setCollectError(mutationErrorMessage(err, "Couldn't record it. Try again."))
      } else {
        setOutcome({
          kind: 'error',
          code: ticketCode,
          message: mutationErrorMessage(err, "Couldn't check this code. Try again."),
        })
      }
    } finally {
      if (owed) inputRef.current?.blur()
      else inputRef.current?.focus()
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const ticketCode = code.trim().toUpperCase()
    if (ticketCode.length >= 4) void check(ticketCode)
  }

  const attendee = outcome && outcome.kind !== 'error' ? outcome.result.attendee : null
  const tier = outcome && outcome.kind !== 'error' ? outcome.result.ticket?.tier?.name : null
  const payment = outcome?.kind === 'due' ? outcome.result.payment : undefined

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
          {outcome?.kind === 'due' && (
            <Alert variant="warning">
              <AlertTitle>
                Collect {rupees(payment?.amountDue)} from {attendee?.name ?? 'this rider'}
              </AlertTitle>
              <AlertDescription>
                <p>
                  {[
                    tier,
                    payment && payment.passes > 1 ? `for ${payment.passes} passes` : null,
                    outcome.code,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {collectError && (
                  <p role="alert" className="mt-1 text-error-text">
                    {collectError}
                  </p>
                )}
                <Button
                  type="button"
                  size="sm"
                  className="mt-2"
                  loading={isLoading}
                  onClick={() => void check(outcome.code, true)}
                >
                  Collected, check in
                </Button>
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
