'use client'

import { useMemo, useState } from 'react'
import {
  CheckIcon,
  PauseIcon,
  PencilSimpleIcon,
  PlayIcon,
  TrashIcon,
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
  ConfirmDialog,
  RowActions,
  SearchInput,
  StatStrip,
  Toolbar,
  describeError,
  type RowAction,
} from '@/components/patterns'
import type { AdminAdCampaign } from '@/entities/admin/model'
import {
  useApproveAdCampaignMutation,
  useGetAdCampaignsQuery,
  useRejectAdCampaignMutation,
} from '@/features/admin/api'
import {
  useDeleteAdCampaignMutation,
  usePauseAdCampaignMutation,
  useUpdateAdCampaignMutation,
} from '@/features/admin/api/moderation'

import { AdminTableCard, ClearFiltersButton } from '../../_components/admin-table-card'
import { NotesDialog } from '../../_components/notes-dialog'
import {
  CAMPAIGN_STATUS,
  PAGE_SIZE,
  firstFieldErrors,
  formatCount,
  formatDate,
  formatPaise,
  statusStyle,
  totalOf,
} from '../../_lib/moderation'
import {
  campaignFormFrom,
  campaignUpdateFrom,
  type CampaignField,
  type CampaignForm,
  type FormErrors,
} from '../_lib/commerce-forms'
import { CampaignEditDialog } from './campaign-edit-dialog'

const COLUMNS = 6
const STATUS_OPTIONS = [
  'PENDING_APPROVAL',
  'ACTIVE',
  'PAUSED',
  'COMPLETED',
  'REJECTED',
  'DRAFT',
] as const

type Pending = { kind: 'delete' | 'pause'; campaign: AdminAdCampaign } | null

function CampaignTotals() {
  const all = useGetAdCampaignsQuery({ limit: 1 })
  const running = useGetAdCampaignsQuery({ limit: 1, status: 'ACTIVE' })
  const paused = useGetAdCampaignsQuery({ limit: 1, status: 'PAUSED' })
  const review = useGetAdCampaignsQuery({ limit: 1, status: 'PENDING_APPROVAL' })
  return (
    <section aria-label="Campaign totals">
      <StatStrip
        items={[
          {
            key: 'all',
            label: 'Campaigns',
            value: totalOf(all),
            loading: all.isLoading,
            qualifier: 'All statuses',
          },
          {
            key: 'running',
            label: 'Running',
            value: totalOf(running),
            loading: running.isLoading,
          },
          {
            key: 'paused',
            label: 'Paused',
            value: totalOf(paused),
            loading: paused.isLoading,
          },
          {
            key: 'review',
            label: 'Awaiting review',
            value: totalOf(review),
            loading: review.isLoading,
          },
        ]}
      />
    </section>
  )
}

export function CampaignsPanel() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<string>('all')
  const [editing, setEditing] = useState<{
    key: number
    campaign: AdminAdCampaign
  } | null>(null)
  const [serverErrors, setServerErrors] = useState<
    FormErrors<CampaignField> | undefined
  >()
  const [rejecting, setRejecting] = useState<AdminAdCampaign | null>(null)
  const [pending, setPending] = useState<Pending>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const filters = useMemo(
    () => ({
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(status !== 'all' ? { status } : {}),
    }),
    [search, status],
  )
  const filtered = Object.keys(filters).length > 0

  const list = useGetAdCampaignsQuery({ ...filters, page, limit: PAGE_SIZE })
  const [update, { isLoading: saving }] = useUpdateAdCampaignMutation()
  const [pause, { isLoading: pausing }] = usePauseAdCampaignMutation()
  const [remove, { isLoading: deleting }] = useDeleteAdCampaignMutation()
  const [approve] = useApproveAdCampaignMutation()
  const [reject, { isLoading: rejectingBusy }] = useRejectAdCampaignMutation()

  const campaigns = list.data?.items ?? []

  const act = async (
    c: AdminAdCampaign,
    fn: () => Promise<unknown>,
    done: string,
    failed: string,
  ) => {
    setBusyId(c.id)
    try {
      await fn()
      toast.success(done)
    } catch (err) {
      toast.error(failed, { description: describeError(err).message })
    } finally {
      setBusyId(null)
    }
  }

  const confirmPending = async () => {
    if (!pending) return
    const { campaign } = pending
    try {
      if (pending.kind === 'pause') {
        await pause(campaign.id).unwrap()
        toast.success(`Paused ${campaign.title}`)
      } else {
        await remove(campaign.id).unwrap()
        toast.success(`Deleted ${campaign.title}`)
      }
      setPending(null)
    } catch (err) {
      toast.error(
        pending.kind === 'pause'
          ? 'Couldn’t pause the campaign'
          : 'Couldn’t delete the campaign',
        {
          description: describeError(err).message,
        },
      )
    }
  }

  const doReject = async (note: string) => {
    if (!rejecting) return
    try {
      await reject({ id: rejecting.id, notes: note || undefined }).unwrap()
      toast.success(`Rejected ${rejecting.title}`)
      setRejecting(null)
    } catch (err) {
      toast.error('Couldn’t reject the campaign', {
        description: describeError(err).message,
      })
    }
  }

  const submitEdit = async (form: CampaignForm) => {
    if (!editing) return
    const data = campaignUpdateFrom(form, campaignFormFrom(editing.campaign))
    if (Object.keys(data).length === 0) {
      setEditing(null)
      return
    }
    setServerErrors(undefined)
    try {
      await update({ id: editing.campaign.id, data }).unwrap()
      toast.success(`Saved ${form.title.trim()}`)
      setEditing(null)
    } catch (err) {
      setServerErrors(firstFieldErrors(err) as FormErrors<CampaignField> | undefined)
      toast.error('Couldn’t save the campaign', {
        description: describeError(err).message,
      })
    }
  }

  const clearFilters = () => {
    setSearch('')
    setStatus('all')
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-5">
      <CampaignTotals />
      <div>
        <Toolbar
          search={
            <SearchInput
              value={search}
              onValueChange={(v) => {
                setSearch(v)
                setPage(1)
              }}
              debounceMs={300}
              placeholder="Search title or button label"
              aria-label="Search campaigns"
            />
          }
          filters={
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-48" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {CAMPAIGN_STATUS[s].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />
        <AdminTableCard
          label="Ad campaigns"
          columns={COLUMNS}
          what="load campaigns"
          loading={list.isLoading}
          fetching={list.isFetching}
          error={list.isError ? list.error : undefined}
          onRetry={() => void list.refetch()}
          isEmpty={campaigns.length === 0}
          emptyTitle={
            filtered ? 'No campaigns match these filters' : 'No ad campaigns yet'
          }
          emptyDescription={
            filtered
              ? 'Try a different search or status.'
              : 'Businesses create campaigns from the brand portal.'
          }
          emptyAction={
            filtered ? <ClearFiltersButton onClick={clearFilters} /> : undefined
          }
          page={page}
          pageSize={PAGE_SIZE}
          total={list.data?.pagination.total}
          onPageChange={setPage}
          itemLabel="campaigns"
          head={
            <TableRow>
              <TableHead>Campaign</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Runs</TableHead>
              <TableHead numeric className="hidden sm:table-cell">
                Budget
              </TableHead>
              <TableHead numeric className="hidden md:table-cell">
                Views · taps
              </TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          }
        >
          {campaigns.map((c) => {
            const st = statusStyle(CAMPAIGN_STATUS, c.status)
            const busy = busyId === c.id
            const actions: RowAction[] = [
              {
                label: 'Edit',
                icon: PencilSimpleIcon,
                onSelect: () => {
                  setServerErrors(undefined)
                  setEditing({ key: Date.now(), campaign: c })
                },
              },
              ...(c.status === 'PENDING_APPROVAL'
                ? [
                    {
                      label: 'Approve',
                      icon: CheckIcon,
                      disabled: busy,
                      onSelect: () =>
                        void act(
                          c,
                          () => approve({ id: c.id }).unwrap(),
                          `Approved ${c.title}`,
                          'Couldn’t approve the campaign',
                        ),
                    },
                    { label: 'Reject', icon: XIcon, onSelect: () => setRejecting(c) },
                  ]
                : []),
              ...(c.status === 'ACTIVE'
                ? [
                    {
                      label: 'Pause',
                      icon: PauseIcon,
                      onSelect: () => setPending({ kind: 'pause', campaign: c }),
                    },
                  ]
                : []),
              ...(c.status === 'PAUSED'
                ? [
                    {
                      label: 'Resume',
                      icon: PlayIcon,
                      disabled: busy,
                      onSelect: () =>
                        void act(
                          c,
                          () => update({ id: c.id, data: { status: 'ACTIVE' } }).unwrap(),
                          `Resumed ${c.title}`,
                          'Couldn’t resume the campaign',
                        ),
                    },
                  ]
                : []),
              {
                label: 'Delete campaign',
                icon: TrashIcon,
                destructive: true,
                separated: true,
                onSelect: () => setPending({ kind: 'delete', campaign: c }),
              },
            ]
            return (
              <TableRow key={c.id}>
                <TableCell primary>
                  <span className="block max-w-[16rem] truncate type-title-sm text-text-primary">
                    {c.title}
                  </span>
                  <span className="block max-w-[16rem] truncate type-caption text-text-muted">
                    {c.business?.displayName ?? '—'}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge tone={st.tone} size="sm">
                    {st.label}
                  </Badge>
                </TableCell>
                <TableCell className="hidden text-text-secondary tabular-nums lg:table-cell">
                  {formatDate(c.startsAt) ?? '—'} to {formatDate(c.endsAt) ?? '—'}
                </TableCell>
                <TableCell numeric className="hidden sm:table-cell">
                  {formatPaise(c.budgetPaise) ?? '—'}
                </TableCell>
                <TableCell numeric className="hidden md:table-cell">
                  {formatCount(c.impressionCount) ?? '—'} ·{' '}
                  {formatCount(c.clickCount) ?? '—'}
                </TableCell>
                <TableCell className="text-right">
                  <RowActions actions={actions} label={`Actions for ${c.title}`} />
                </TableCell>
              </TableRow>
            )
          })}
        </AdminTableCard>
      </div>

      {editing && (
        <CampaignEditDialog
          key={editing.key}
          open
          onOpenChange={(o) => !o && setEditing(null)}
          businessName={editing.campaign.business?.displayName ?? 'Campaign'}
          initial={campaignFormFrom(editing.campaign)}
          saving={saving}
          serverErrors={serverErrors}
          onSubmit={(f) => void submitEdit(f)}
        />
      )}

      {rejecting && (
        <NotesDialog
          key={rejecting.id}
          open
          onOpenChange={(o) => !o && setRejecting(null)}
          title={`Reject ${rejecting.title}?`}
          description="The campaign won’t be served. The note is saved on the campaign as the review note."
          noteLabel="Reason"
          maxLength={2000}
          confirmLabel="Reject campaign"
          destructive
          loading={rejectingBusy}
          onConfirm={(note) => void doReject(note)}
        />
      )}

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        destructive={pending?.kind === 'delete'}
        loading={pausing || deleting}
        title={
          pending
            ? `${pending.kind === 'pause' ? 'Pause' : 'Delete'} ${pending.campaign.title}?`
            : ''
        }
        description={
          pending?.kind === 'pause'
            ? 'The campaign stops being served until you resume it.'
            : 'The campaign and its view and tap counts are removed for good. This can’t be undone.'
        }
        confirmLabel={pending?.kind === 'pause' ? 'Pause campaign' : 'Delete campaign'}
        onConfirm={confirmPending}
      />
    </div>
  )
}
