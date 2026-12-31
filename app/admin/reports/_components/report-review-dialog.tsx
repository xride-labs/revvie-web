'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowSquareOutIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { KeyValueList } from '@/components/patterns'
import type { AdminReportRecord } from '@/entities/admin/model'

import {
  REPORT_PRIORITY,
  REPORT_STATUS,
  REPORT_STATUSES,
  formatDateTime,
  statusStyle,
  type ReportStatus,
} from '../../_lib/moderation'
import { useConsumerHref } from '@/components/admin/admin-viewer'
import { reportTarget, reportTargetName } from '../_lib/report-target'
import { ReportedContent, type RemovableKind } from './reported-content'

const RESOLUTION_MAX = 2000

/**
 * Review one report: read it, open the reported item, set the status and write the resolution
 * note (`PATCH /admin/reports/:id {status, resolution}`). The list endpoint doesn't return a
 * saved note, so an empty note field leaves any earlier note as it is.
 */
export function ReportReviewDialog({
  report,
  open,
  onOpenChange,
  saving,
  onSubmit,
}: {
  report: AdminReportRecord
  open: boolean
  onOpenChange: (open: boolean) => void
  saving: boolean
  onSubmit: (data: { status: ReportStatus; resolution?: string }) => void
}) {
  const toConsumer = useConsumerHref()
  const current = report.status.toLowerCase()
  const [status, setStatus] = useState<ReportStatus>(
    (REPORT_STATUSES as readonly string[]).includes(current)
      ? (current as ReportStatus)
      : 'pending',
  )
  const [note, setNote] = useState('')
  const tooLong = note.trim().length > RESOLUTION_MAX
  const target = reportTarget(report)
  const targetName = reportTargetName(report)
  const itemId = report.reportedItem?.id ?? ''
  const removable: RemovableKind | null =
    itemId && (target.kind === 'Post' || target.kind === 'Comment')
      ? (target.kind.toLowerCase() as RemovableKind)
      : null
  // Fill in what was done, for the admin to save; a note already typed is kept.
  const recordRemoval = () => {
    setStatus('resolved')
    setNote((n) => n || `${target.kind} removed.`)
  }
  const priority = statusStyle(REPORT_PRIORITY, report.priority)
  const unchanged = status === current && !note.trim()

  return (
    <Dialog open={open} onOpenChange={(o) => (!saving ? onOpenChange(o) : undefined)}>
      <DialogContent size="lg" className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{report.title}</DialogTitle>
          <DialogDescription>
            {target.kind} reported by {report.reporter?.name || 'an unknown rider'} on{' '}
            {formatDateTime(report.createdAt) ?? 'an unknown date'}.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={priority.tone} size="sm">
              {priority.label} priority
            </Badge>
            <Badge tone={statusStyle(REPORT_STATUS, report.status).tone} size="sm">
              {statusStyle(REPORT_STATUS, report.status).label}
            </Badge>
          </div>
          {report.description && (
            <p className="whitespace-pre-line type-body-dense text-text-primary">
              {report.description}
            </p>
          )}
          <KeyValueList
            columns={2}
            items={[
              {
                label: 'Reported item',
                value: targetName ? `${target.kind}: ${targetName}` : target.kind,
              },
              {
                label: 'Item ID',
                value: report.reportedItem?.id || null,
                copyable: report.reportedItem?.id || undefined,
                mono: true,
              },
              { label: 'Reporter', value: report.reporter?.name || null },
              { label: 'Report ID', value: report.id, copyable: report.id, mono: true },
            ]}
          />
          {removable ? (
            <ReportedContent kind={removable} id={itemId} onRemoved={recordRemoval} />
          ) : target.href ? (
            <Button variant="secondary" asChild className="self-start">
              <Link href={toConsumer(target.href)}>
                <ArrowSquareOutIcon size={18} aria-hidden />
                {target.linkLabel}
              </Link>
            </Button>
          ) : (
            <p className="type-caption text-text-muted">
              {target.kind === 'Message'
                ? 'A message can’t be opened or removed from here yet.'
                : 'This item has no page on the web console.'}
            </p>
          )}
          <form
            id="report-review-form"
            className="flex flex-col gap-4 border-t border-hairline pt-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (tooLong || unchanged) return
              onSubmit({ status, ...(note.trim() ? { resolution: note.trim() } : {}) })
            }}
          >
            <FormField label="Status">
              <Select value={status} onValueChange={(v) => setStatus(v as ReportStatus)}>
                <SelectTrigger className="sm:w-64">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {REPORT_STATUS[s].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              label="Resolution note"
              optional
              hint="What was done and why. Saved on the report; leave empty to keep any earlier note."
              error={
                tooLong
                  ? `Keep the note under ${RESOLUTION_MAX.toLocaleString('en-IN')} characters.`
                  : undefined
              }
            >
              <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
            </FormField>
          </form>
        </div>
        <DialogFooter>
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="report-review-form"
            loading={saving}
            loadingText="Saving"
            disabled={tooLong || unchanged}
          >
            Save review
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
