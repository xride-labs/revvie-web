'use client'

import * as React from 'react'

import { describeError } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormField } from '@/components/ui/form-field'
import { toast } from '@/components/ui/sonner'
import { Textarea } from '@/components/ui/textarea'
import {
  LISTING_REPORT_REASONS,
  listingReportInputSchema,
  useReportMarketplaceListingMutation,
  type ListingReportReason,
} from '@/features/listing-reports/api'
import { cn } from '@/lib/utils'

/** Files a moderation report (`POST /posts/reports`, type "listing"). Signed-in users only. */
export function ReportListingDialog({
  open,
  onOpenChange,
  listingId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  listingId: string
}) {
  const [report, { isLoading }] = useReportMarketplaceListingMutation()
  const [reason, setReason] = React.useState<ListingReportReason | null>(null)
  const [details, setDetails] = React.useState('')
  const [errors, setErrors] = React.useState<{ reason?: string; details?: string }>({})
  const name = React.useId()

  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setReason(null)
      setDetails('')
      setErrors({})
    }
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const parsed = listingReportInputSchema.safeParse({
      listingId,
      reason: reason ?? undefined,
      details: details.trim() || undefined,
    })
    if (!parsed.success) {
      const next: typeof errors = {}
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'reason') next.reason ??= 'Choose a reason'
        if (issue.path[0] === 'details') next.details ??= issue.message
      }
      setErrors(next)
      return
    }
    setErrors({})
    try {
      await report(parsed.data).unwrap()
      toast.success('Report sent', {
        description: 'The moderation team reviews every report.',
      })
      onOpenChange(false)
    } catch (error) {
      const { status, message } = describeError(error)
      if (status === 409) {
        toast('You already reported this listing', {
          description: 'Your earlier report is still being reviewed.',
        })
        onOpenChange(false)
        return
      }
      toast.error("Couldn't send the report", {
        description: message ?? 'Check your connection and try again.',
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="form">
        <DialogHeader>
          <DialogTitle>Report this listing</DialogTitle>
          <DialogDescription>
            Reports go to the Revvie moderation team. The seller is not told who reported it.
          </DialogDescription>
        </DialogHeader>
        <form id="report-listing-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
          <fieldset aria-describedby={errors.reason ? `${name}-error` : undefined}>
            <legend className="mb-2 font-display text-xs leading-4 font-semibold tracking-[0.033em] text-text-secondary">
              What is wrong with it?
            </legend>
            <div className="flex flex-col divide-y divide-hairline overflow-hidden rounded-sm bg-elevated">
              {LISTING_REPORT_REASONS.map((option) => (
                <label
                  key={option}
                  className={cn(
                    'flex min-h-12 cursor-pointer items-center gap-3 px-3.5 type-body text-text-primary transition-colors hover:bg-surface-light',
                    'has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-brand-primary',
                  )}
                >
                  <input
                    type="radio"
                    name={name}
                    value={option}
                    checked={reason === option}
                    onChange={() => {
                      setReason(option)
                      setErrors((prev) => ({ ...prev, reason: undefined }))
                    }}
                    className="size-[18px] accent-brand-primary-fill"
                  />
                  {option}
                </label>
              ))}
            </div>
            {errors.reason && (
              <p id={`${name}-error`} role="alert" className="mt-1.5 type-caption text-error-text">
                {errors.reason}
              </p>
            )}
          </fieldset>
          <FormField label="Details" optional error={errors.details} hint="Anything that helps the team check it.">
            <Textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={2000}
            />
          </FormField>
        </form>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="report-listing-form" loading={isLoading} loadingText="Sending">
            Send report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
