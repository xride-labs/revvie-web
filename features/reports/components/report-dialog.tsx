'use client'

import { useId, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FieldMessage, FormField } from '@/components/ui/form-field'
import { toast } from '@/components/ui/sonner'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

import {
  REPORT_REASONS,
  createReportInputSchema,
  reportTitle,
  useCreateReportMutation,
  type ReportReasonId,
  type ReportTargetType,
} from '../api'

export interface ReportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  targetType: ReportTargetType
  targetId: string
  /** Shown in the title and stored as the report subject, e.g. "Asha Rao" or "post by Asha". */
  subject: string
}

/** Files a real report (`POST /posts/reports`) that lands in the admin moderation queue. */
export function ReportDialog({
  open,
  onOpenChange,
  targetType,
  targetId,
  subject,
}: ReportDialogProps) {
  const groupId = useId()
  const [reason, setReason] = useState<ReportReasonId | null>(null)
  const [details, setDetails] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [detailsError, setDetailsError] = useState<string | null>(null)
  const [createReport, { isLoading }] = useCreateReportMutation()

  const reset = () => {
    setReason(null)
    setDetails('')
    setError(null)
    setDetailsError(null)
  }

  const submit = async () => {
    if (!reason) {
      setError('Choose a reason')
      return
    }
    const parsed = createReportInputSchema.safeParse({
      type: targetType,
      title: reportTitle(reason, subject),
      description: details.trim() ? details : undefined,
      reportedItemId: targetId,
    })
    if (!parsed.success) {
      setDetailsError(
        parsed.error.issues.find((i) => i.path[0] === 'description')?.message ??
          'Check the details and try again',
      )
      return
    }
    try {
      await createReport(parsed.data).unwrap()
      toast.success('Report sent', {
        description: 'The Revvie team reviews every report.',
      })
      reset()
      onOpenChange(false)
    } catch (err) {
      const status = (err as { status?: number })?.status
      if (status === 409) {
        setError('You already reported this. The team is still reviewing it.')
      } else {
        setError("Couldn't send the report. Check your connection and try again.")
      }
    }
  }

  const noun = targetType === 'user' ? 'rider' : targetType

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (isLoading) return
        if (!o) reset()
        onOpenChange(o)
      }}
    >
      <DialogContent size="form">
        <DialogHeader>
          <DialogTitle className="type-headline">Report this {noun}</DialogTitle>
          <DialogDescription>
            Tell us what&apos;s wrong with this {noun}. Reports are private: nobody is told who sent one.
          </DialogDescription>
        </DialogHeader>

        <fieldset className="flex flex-col gap-2" aria-describedby={error ? `${groupId}-err` : undefined}>
          <legend className="mb-1 font-display text-xs font-semibold tracking-[0.4px] text-text-secondary">
            Reason
          </legend>
          <div className="flex flex-col divide-y divide-hairline rounded-lg border border-border">
            {REPORT_REASONS.map((r) => {
              const id = `${groupId}-${r.id}`
              return (
                <label
                  key={r.id}
                  htmlFor={id}
                  className={cn(
                    'flex min-h-12 cursor-pointer items-center gap-3 px-3.5 type-body-dense text-text-primary transition-colors hover:bg-elevated',
                    reason === r.id && 'bg-brand-primary-soft',
                  )}
                >
                  <input
                    id={id}
                    type="radio"
                    name={`${groupId}-reason`}
                    value={r.id}
                    checked={reason === r.id}
                    onChange={() => {
                      setReason(r.id)
                      setError(null)
                    }}
                    className="size-4 accent-brand-primary-fill"
                  />
                  {r.label}
                </label>
              )
            })}
          </div>
          {error && (
            <FieldMessage id={`${groupId}-err`} error>
              {error}
            </FieldMessage>
          )}
        </fieldset>

        <FormField label="Details" optional error={detailsError ?? undefined}>
          <Textarea
            value={details}
            onChange={(e) => {
              setDetails(e.target.value)
              setDetailsError(null)
            }}
            rows={3}
            maxLength={2000}
            placeholder="What happened? Links or dates help."
          />
        </FormField>

        <DialogFooter>
          <Button
            variant="secondary"
            onClick={() => {
              reset()
              onOpenChange(false)
            }}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button onClick={submit} loading={isLoading} loadingText="Sending">
            Send report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
