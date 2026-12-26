'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowSquareOutIcon,
  MagnifyingGlassIcon,
  NotePencilIcon,
  XIcon,
} from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/components/ui/sonner'
import { TableCell, TableHead, TableRow } from '@/components/ui/table'
import {
  PageHeader,
  RowActions,
  StatStrip,
  Toolbar,
  describeError,
  type RowAction,
} from '@/components/patterns'
import type { AdminReportRecord } from '@/entities/admin/model'
import { useGetReportsQuery, useUpdateReportMutation } from '@/features/admin/api'

import {
  AdminTableCard,
  ClearFiltersButton,
  RowTitleButton,
} from '../_components/admin-table-card'
import {
  PAGE_SIZE,
  REPORT_PRIORITIES,
  REPORT_PRIORITY,
  REPORT_STATUS,
  REPORT_STATUSES,
  formatDate,
  statusStyle,
  totalOf,
  type ReportStatus,
} from '../_lib/moderation'
import { ReportReviewDialog } from './_components/report-review-dialog'
import { reportTarget, reportTargetName } from './_lib/report-target'
import { useConsumerHref } from '@/components/admin/admin-viewer'

const COLUMNS = 6

/** Platform totals per status (one-row queries), never counted from the page on screen. */
function ReportTotals() {
  const pending = useGetReportsQuery({ limit: 1, status: 'pending' })
  const investigating = useGetReportsQuery({ limit: 1, status: 'investigating' })
  const resolved = useGetReportsQuery({ limit: 1, status: 'resolved' })
  const dismissed = useGetReportsQuery({ limit: 1, status: 'dismissed' })
  return (
    <section aria-label="Report totals">
      <StatStrip
        items={[
          {
            key: 'pending',
            label: 'Pending',
            value: totalOf(pending),
            loading: pending.isLoading,
            qualifier: 'Not looked at yet',
          },
          {
            key: 'investigating',
            label: 'Investigating',
            value: totalOf(investigating),
            loading: investigating.isLoading,
          },
          {
            key: 'resolved',
            label: 'Resolved',
            value: totalOf(resolved),
            loading: resolved.isLoading,
          },
          {
            key: 'dismissed',
            label: 'Dismissed',
            value: totalOf(dismissed),
            loading: dismissed.isLoading,
          },
        ]}
      />
    </section>
  )
}

export default function AdminReportsPage() {
  const toConsumer = useConsumerHref()
  const router = useRouter()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<string>('pending')
  const [priority, setPriority] = useState<string>('all')
  const [reviewing, setReviewing] = useState<{
    key: number
    report: AdminReportRecord
  } | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const filters = useMemo(
    () => ({
      ...(status !== 'all' ? { status } : {}),
      ...(priority !== 'all' ? { priority } : {}),
    }),
    [status, priority],
  )
  const list = useGetReportsQuery({ ...filters, page, limit: PAGE_SIZE })
  const [updateReport, { isLoading: saving }] = useUpdateReportMutation()
  const reports = list.data?.items ?? []
  const defaultView = status === 'pending' && priority === 'all'

  const save = async (
    report: AdminReportRecord,
    data: { status: ReportStatus; resolution?: string },
  ) => {
    setBusyId(report.id)
    try {
      await updateReport({ reportId: report.id, data }).unwrap()
      toast.success(`Report marked ${REPORT_STATUS[data.status].label.toLowerCase()}`, {
        description: data.resolution ? 'Resolution note saved.' : undefined,
      })
      setReviewing(null)
    } catch (err) {
      toast.error('Couldn’t update the report', {
        description: describeError(err).message,
      })
    } finally {
      setBusyId(null)
    }
  }

  const resetFilters = () => {
    setStatus('pending')
    setPriority('all')
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Reports"
        description="Reports riders filed about posts, rides, clubs, listings and other riders. Open the reported item, act on it from its own page, then record what you did here."
      />

      <ReportTotals />

      <div>
        <Toolbar
          filters={
            <>
              <Select
                value={status}
                onValueChange={(v) => {
                  setStatus(v)
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-44" aria-label="Filter by status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {REPORT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {REPORT_STATUS[s].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={priority}
                onValueChange={(v) => {
                  setPriority(v)
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-44" aria-label="Filter by priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any priority</SelectItem>
                  {REPORT_PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {REPORT_PRIORITY[p].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          }
        />

        <AdminTableCard
          label="Reports"
          columns={COLUMNS}
          what="load reports"
          loading={list.isLoading}
          fetching={list.isFetching}
          error={list.isError ? list.error : undefined}
          onRetry={() => void list.refetch()}
          isEmpty={reports.length === 0}
          emptyTitle={
            defaultView ? 'No pending reports' : 'No reports match these filters'
          }
          emptyDescription={
            defaultView
              ? 'New reports from riders show up here.'
              : 'Try another status or priority.'
          }
          emptyAction={
            !defaultView ? <ClearFiltersButton onClick={resetFilters} /> : undefined
          }
          page={page}
          pageSize={PAGE_SIZE}
          total={list.data?.pagination.total}
          onPageChange={setPage}
          itemLabel="reports"
          head={
            <TableRow>
              <TableHead>Report</TableHead>
              <TableHead className="hidden md:table-cell">Reported item</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead className="hidden sm:table-cell">Status</TableHead>
              <TableHead className="hidden lg:table-cell">Filed</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          }
        >
          {reports.map((report) => {
            const target = reportTarget(report)
            const name = reportTargetName(report)
            const pr = statusStyle(REPORT_PRIORITY, report.priority)
            const st = statusStyle(REPORT_STATUS, report.status)
            const s = report.status.toLowerCase()
            const busy = busyId === report.id
            const review = () => setReviewing({ key: Date.now(), report })
            const actions: RowAction[] = [
              { label: 'Review', icon: NotePencilIcon, onSelect: review },
              ...(target.href && target.linkLabel
                ? [
                    {
                      label: target.linkLabel,
                      icon: ArrowSquareOutIcon,
                      onSelect: () => router.push(toConsumer(target.href as string)),
                    },
                  ]
                : []),
              ...(s === 'pending'
                ? [
                    {
                      label: 'Start investigating',
                      icon: MagnifyingGlassIcon,
                      separated: true,
                      disabled: busy,
                      onSelect: () => void save(report, { status: 'investigating' }),
                    },
                  ]
                : []),
              ...(s === 'pending' || s === 'investigating'
                ? [
                    {
                      label: 'Dismiss',
                      icon: XIcon,
                      separated: s !== 'pending',
                      disabled: busy,
                      onSelect: () => void save(report, { status: 'dismissed' }),
                    },
                  ]
                : []),
            ]
            return (
              <TableRow key={report.id}>
                <TableCell>
                  <RowTitleButton
                    onClick={review}
                    title={report.title}
                    caption={`By ${report.reporter?.name || 'unknown rider'}`}
                  />
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <span className="block text-text-primary">{target.kind}</span>
                  {name && (
                    <span className="block max-w-[14rem] truncate type-caption text-text-muted">
                      {name}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge tone={pr.tone} size="sm">
                    {pr.label}
                  </Badge>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <Badge tone={st.tone} size="sm">
                    {st.label}
                  </Badge>
                </TableCell>
                <TableCell className="hidden text-text-secondary tabular-nums lg:table-cell">
                  {formatDate(report.createdAt) ?? '—'}
                </TableCell>
                <TableCell className="text-right">
                  <RowActions
                    actions={actions}
                    label={`Actions for report ${report.title}`}
                  />
                </TableCell>
              </TableRow>
            )
          })}
        </AdminTableCard>
      </div>

      {reviewing && (
        <ReportReviewDialog
          key={reviewing.key}
          report={reviewing.report}
          open
          onOpenChange={(o) => !o && setReviewing(null)}
          saving={saving}
          onSubmit={(data) => void save(reviewing.report, data)}
        />
      )}
    </div>
  )
}
