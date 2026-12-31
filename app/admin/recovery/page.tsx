'use client'

import { useState } from 'react'
import {
  ChatCircleTextIcon,
  CheckCircleIcon,
  EyeIcon,
  XCircleIcon,
} from '@phosphor-icons/react'

import { useAdminViewer } from '@/components/admin/admin-viewer'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FieldMessage, FormField } from '@/components/ui/form-field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import { TableCell, TableHead, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  ErrorState,
  KeyValueList,
  PageHeader,
  RowActions,
  Timeline,
  Toolbar,
  describeError,
  type RowAction,
} from '@/components/patterns'
import type {
  AdminRecoveryCase,
  RecoveryFactor,
  RecoveryStatus,
} from '@/entities/admin/model'
import {
  useApproveRecoveryMutation,
  useGetRecoveriesQuery,
  useGetRecoveryQuery,
  useRejectRecoveryMutation,
  useRequestRecoveryInfoMutation,
} from '@/features/admin/api'

import { AdminDetailSheet } from '../_components/admin-detail-sheet'
import {
  AdminTableCard,
  ClearFiltersButton,
  RowTitleButton,
} from '../_components/admin-table-card'
import { NotesDialog } from '../_components/notes-dialog'
import { formatDateTime, statusStyle } from '../_lib/moderation'
import {
  RECOVERY_FACTORS,
  RECOVERY_LIST_LIMIT,
  RECOVERY_STATUS,
  RECOVERY_STATUSES,
  canApprove,
  isActionable,
  recoveryTimeline,
} from './_lib/recovery'

const COLUMNS = 5
const NOTE_MAX = 1000

type Decision =
  | { kind: 'info' | 'reject'; key: number; rc: AdminRecoveryCase }
  | { kind: 'approve'; key: number; rc: AdminRecoveryCase }

function riderName(rc: AdminRecoveryCase): string {
  if (!rc.user) return 'No matching account'
  return rc.user.name || (rc.user.username ? `@${rc.user.username}` : 'Unnamed rider')
}

function destination(rc: AdminRecoveryCase): string {
  return `${rc.destinationChannel === 'EMAIL' ? 'Email' : 'Phone'} · ${rc.destinationValue}`
}

/**
 * Assisted account recovery: riders who lost every way to sign in and proved control of a new
 * email or phone. Approval starts a seven-day hold, after which the new sign-in is released and
 * the chosen old factors are retired (job `processDueAccountRecoveries`).
 */
export default function AdminRecoveryPage() {
  const viewer = useAdminViewer()
  const canDecide = viewer.isSuperAdmin

  const [status, setStatus] = useState<RecoveryStatus | 'all'>('PENDING_REVIEW')
  const [detailId, setDetailId] = useState<string | null>(null)
  const [decision, setDecision] = useState<Decision | null>(null)

  const list = useGetRecoveriesQuery({
    limit: RECOVERY_LIST_LIMIT,
    ...(status !== 'all' ? { status } : {}),
  })
  const rows = list.data ?? []
  const capped = rows.length >= RECOVERY_LIST_LIMIT

  const [approve, approveState] = useApproveRecoveryMutation()
  const [reject, rejectState] = useRejectRecoveryMutation()
  const [requestInfo, infoState] = useRequestRecoveryInfoMutation()

  const runNote = async (kind: 'info' | 'reject', rc: AdminRecoveryCase, note: string) => {
    try {
      if (kind === 'reject') {
        await reject({ id: rc.id, note: note || undefined }).unwrap()
        toast.success('Recovery rejected')
      } else {
        await requestInfo({ id: rc.id, note: note || undefined }).unwrap()
        toast.success('Asked the rider for more information')
      }
      setDecision(null)
    } catch (err) {
      toast.error(
        kind === 'reject' ? 'Couldn’t reject the recovery' : 'Couldn’t ask for more information',
        { description: describeError(err).message },
      )
    }
  }

  const actionsFor = (rc: AdminRecoveryCase): RowAction[] => {
    const open = (kind: Decision['kind']) => setDecision({ kind, key: Date.now(), rc })
    const actions: RowAction[] = [
      { label: 'View details', icon: EyeIcon, onSelect: () => setDetailId(rc.id) },
    ]
    if (!isActionable(rc.status)) return actions
    actions.push({
      label: 'Ask for more info',
      icon: ChatCircleTextIcon,
      onSelect: () => open('info'),
    })
    if (canDecide) {
      actions.push(
        {
          label: 'Approve',
          icon: CheckCircleIcon,
          onSelect: () => open('approve'),
          disabled: !canApprove(rc),
          separated: true,
        },
        { label: 'Reject', icon: XCircleIcon, onSelect: () => open('reject'), destructive: true },
      )
    }
    return actions
  }

  const filtered = status !== 'PENDING_REVIEW'

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Account recovery"
        description={
          canDecide
            ? 'Riders who lost every way to sign in and proved they control a new email or phone. Approving starts a seven-day hold; the rider is told on every sign-in method they still have, so the real owner can stop it.'
            : 'Riders who lost every way to sign in. You can review requests and ask for more information; approving or rejecting needs an Admin.'
        }
      />

      <div>
        <Toolbar
          filters={
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as RecoveryStatus | 'all')}
            >
              <SelectTrigger className="w-56" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {RECOVERY_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {RECOVERY_STATUS[s].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />

        <AdminTableCard
          label="Recovery requests"
          columns={COLUMNS}
          what="load recovery requests"
          loading={list.isLoading}
          fetching={list.isFetching}
          error={list.isError ? list.error : undefined}
          onRetry={() => void list.refetch()}
          isEmpty={rows.length === 0}
          emptyTitle={filtered ? 'No requests with this status' : 'Nothing waiting for review'}
          emptyDescription={
            filtered
              ? 'Pick another status to see other requests.'
              : 'New recovery requests from riders show up here.'
          }
          emptyAction={
            filtered ? (
              <ClearFiltersButton onClick={() => setStatus('PENDING_REVIEW')} />
            ) : undefined
          }
          head={
            <TableRow>
              <TableHead>Rider</TableHead>
              <TableHead className="hidden md:table-cell">New sign-in</TableHead>
              <TableHead className="hidden sm:table-cell">Status</TableHead>
              <TableHead className="hidden sm:table-cell">Requested</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          }
        >
          {rows.map((rc) => {
            const st = statusStyle(RECOVERY_STATUS, rc.status)
            const state = (
              <>
                <Badge tone={st.tone} size="sm">
                  {st.label}
                </Badge>
                {rc.status === 'APPROVED' && rc.releaseAt ? (
                  <span className="mt-1 block type-caption whitespace-normal text-text-muted">
                    Hold ends {formatDateTime(rc.releaseAt)}
                  </span>
                ) : null}
              </>
            )
            return (
              <TableRow key={rc.id}>
                <TableCell primary>
                  {/* Narrow screens have no room for more columns: the new sign-in and the status go under the name. */}
                  <RowTitleButton
                    onClick={() => setDetailId(rc.id)}
                    title={riderName(rc)}
                    caption={
                      <>
                        {rc.user?.username ? (
                          <span className="max-md:hidden">@{rc.user.username}</span>
                        ) : null}
                        <span className="md:hidden">{rc.destinationValue}</span>
                      </>
                    }
                  />
                  <div className="pb-1 sm:hidden">{state}</div>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <span className="block max-w-[18rem] truncate type-body-dense text-text-primary">
                    {rc.destinationValue}
                  </span>
                  <span className="type-caption text-text-muted">
                    {rc.destinationChannel === 'EMAIL' ? 'Email, verified' : 'Phone, verified'}
                  </span>
                </TableCell>
                <TableCell className="hidden sm:table-cell">{state}</TableCell>
                <TableCell className="hidden sm:table-cell whitespace-nowrap type-body-dense text-text-secondary">
                  {formatDateTime(rc.createdAt) ?? '—'}
                </TableCell>
                <TableCell>
                  <RowActions actions={actionsFor(rc)} label={`Actions for ${riderName(rc)}`} />
                </TableCell>
              </TableRow>
            )
          })}
        </AdminTableCard>
        {capped && !list.isError ? (
          <p className="mt-2 type-caption text-text-muted">
            Showing the newest {RECOVERY_LIST_LIMIT}. The API returns no more than that; filter
            by status to see older requests.
          </p>
        ) : null}
      </div>

      <RecoveryDetailSheet
        id={detailId}
        onClose={() => setDetailId(null)}
        actionsFor={actionsFor}
      />

      {decision && decision.kind !== 'approve' ? (
        <NotesDialog
          key={decision.key}
          open
          onOpenChange={(o) => !o && setDecision(null)}
          title={
            decision.kind === 'reject'
              ? `Reject recovery for ${riderName(decision.rc)}?`
              : 'Ask the rider for more information'
          }
          description={
            decision.kind === 'reject'
              ? 'The request is closed and the account stays as it is. The note is kept with the request for the audit trail.'
              : 'The request moves to “Asked for more info”. The note is kept with the request.'
          }
          noteLabel={decision.kind === 'reject' ? 'Reason' : 'What you need'}
          maxLength={NOTE_MAX}
          confirmLabel={decision.kind === 'reject' ? 'Reject' : 'Ask for info'}
          destructive={decision.kind === 'reject'}
          loading={rejectState.isLoading || infoState.isLoading}
          onConfirm={(note) => runNote(decision.kind as 'info' | 'reject', decision.rc, note)}
        />
      ) : null}

      {decision?.kind === 'approve' ? (
        <ApproveDialog
          key={decision.key}
          rc={decision.rc}
          loading={approveState.isLoading}
          onCancel={() => setDecision(null)}
          onConfirm={async (factors, note) => {
            try {
              const res = await approve({
                id: decision.rc.id,
                retireFactors: factors,
                note: note || undefined,
              }).unwrap()
              toast.success('Recovery approved', {
                description: res.releaseAt
                  ? `The hold ends ${formatDateTime(res.releaseAt)}.`
                  : 'The seven-day hold has started.',
              })
              setDecision(null)
            } catch (err) {
              toast.error('Couldn’t approve the recovery', {
                description: describeError(err).message,
              })
            }
          }}
        />
      ) : null}
    </div>
  )
}

function RecoveryDetailSheet({
  id,
  onClose,
  actionsFor,
}: {
  id: string | null
  onClose: () => void
  actionsFor: (rc: AdminRecoveryCase) => RowAction[]
}) {
  const detail = useGetRecoveryQuery(id ?? '', { skip: !id })
  // Not `data` while open: after a decision it still holds the request as it was before,
  // with the actions that no longer apply.
  const rc = id ? detail.currentData : detail.data
  const st = rc ? statusStyle(RECOVERY_STATUS, rc.status) : null
  const decisions = rc ? actionsFor(rc).filter((a) => a.label !== 'View details') : []

  return (
    <AdminDetailSheet
      open={!!id}
      onOpenChange={(o) => !o && onClose()}
      title={rc ? riderName(rc) : 'Recovery request'}
      description={rc ? destination(rc) : undefined}
      badges={
        st ? (
          <Badge tone={st.tone} size="sm">
            {st.label}
          </Badge>
        ) : undefined
      }
      footer={
        decisions.length > 0 ? (
          <>
            {decisions.map((a) => (
              <Button
                key={a.label}
                size="sm"
                variant={
                  a.destructive ? 'destructive-soft' : a.label === 'Approve' ? 'default' : 'secondary'
                }
                disabled={a.disabled}
                onClick={() => {
                  onClose()
                  a.onSelect()
                }}
              >
                {a.label}
              </Button>
            ))}
          </>
        ) : undefined
      }
    >
      {detail.isError ? (
        <ErrorState
          variant="panel"
          what="load this request"
          error={detail.error}
          onRetry={() => void detail.refetch()}
          retrying={detail.isFetching}
        />
      ) : !rc ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      ) : (
        <>
          {!rc.user ? (
            <p className="type-body-dense text-warning-text">
              No account matched this request, so it can’t be approved.
            </p>
          ) : null}
          <KeyValueList
            items={[
              { label: 'New sign-in (verified)', value: destination(rc), copyable: rc.destinationValue },
              { label: 'Requested', value: formatDateTime(rc.createdAt) },
              { label: 'Request expires', value: formatDateTime(rc.expiresAt) },
              { label: 'Hold ends', value: formatDateTime(rc.releaseAt) },
              {
                label: 'Old sign-ins to retire',
                value: rc.retireFactors.length
                  ? rc.retireFactors
                      .map((f) => RECOVERY_FACTORS.find((o) => o.value === f)?.label ?? f)
                      .join(', ')
                  : null,
              },
              { label: 'Reviewer', value: rc.reviewer?.name },
              { label: 'Last error', value: rc.lastError },
            ]}
          />
          {rc.explanation ? (
            <section className="flex flex-col gap-1">
              <h3 className="type-label text-text-muted">Rider’s explanation</h3>
              <p className="whitespace-pre-wrap type-body text-text-primary">{rc.explanation}</p>
            </section>
          ) : null}
          {rc.reviewerNote ? (
            <section className="flex flex-col gap-1">
              <h3 className="type-label text-text-muted">Reviewer note</h3>
              <p className="whitespace-pre-wrap type-body text-text-primary">{rc.reviewerNote}</p>
            </section>
          ) : null}
          <section className="flex flex-col gap-2">
            <h3 className="type-label text-text-muted">History</h3>
            {rc.events.length === 0 ? (
              <p className="type-body-dense text-text-secondary">No events recorded yet.</p>
            ) : (
              <Timeline items={recoveryTimeline(rc.events)} />
            )}
          </section>
          <p className="type-caption text-text-muted">
            Codes, receipts and the rider’s old sign-in details are never shown here.
          </p>
        </>
      )}
    </AdminDetailSheet>
  )
}

function ApproveDialog({
  rc,
  loading,
  onCancel,
  onConfirm,
}: {
  rc: AdminRecoveryCase
  loading: boolean
  onCancel: () => void
  onConfirm: (factors: RecoveryFactor[], note: string) => void
}) {
  const [factors, setFactors] = useState<RecoveryFactor[]>([])
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const tooLong = note.trim().length > NOTE_MAX
  const noFactors = factors.length === 0

  const toggle = (f: RecoveryFactor) =>
    setFactors((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]))

  return (
    <Dialog open onOpenChange={(o) => !o && !loading && onCancel()}>
      <DialogContent size="form">
        <DialogHeader>
          <DialogTitle>Approve recovery for {riderName(rc)}?</DialogTitle>
          <DialogDescription>
            A seven-day hold starts now. When it ends, {destination(rc)} becomes a sign-in for
            this account and the methods you tick below are removed. The rider is told on every
            method they still have.
          </DialogDescription>
        </DialogHeader>
        <form
          id="approve-recovery"
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            setTried(true)
            if (noFactors || tooLong) return
            onConfirm(factors, note.trim())
          }}
        >
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 type-title-sm text-text-primary">
              Old sign-in methods to remove
            </legend>
            {RECOVERY_FACTORS.map((f) => {
              const id = `retire-${f.value}`
              return (
                <label
                  key={f.value}
                  htmlFor={id}
                  className="flex min-h-11 cursor-pointer items-start gap-3 rounded-sm py-2"
                >
                  <Checkbox
                    id={id}
                    className="mt-0.5"
                    checked={factors.includes(f.value)}
                    onCheckedChange={() => toggle(f.value)}
                  />
                  <span className="flex flex-col">
                    <span className="type-body-dense text-text-primary">{f.label}</span>
                    <span className="type-caption text-text-muted">{f.hint}</span>
                  </span>
                </label>
              )
            })}
            {tried && noFactors ? (
              <FieldMessage error>Pick at least one method to remove.</FieldMessage>
            ) : null}
          </fieldset>
          <FormField
            label="Note"
            optional
            hint="Kept with the request for the audit trail."
            error={tooLong ? `Keep the note under ${NOTE_MAX.toLocaleString('en-IN')} characters.` : undefined}
          >
            <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </FormField>
        </form>
        <DialogFooter>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="approve-recovery" loading={loading}>
            Approve and start hold
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
