'use client'

import { useState } from 'react'
import { PlusIcon } from '@phosphor-icons/react'

import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  RowActions,
  SearchInput,
  SectionHeader,
  TableMessageRow,
  TablePagination,
  TableSkeletonRows,
  Toolbar,
  type RowAction,
} from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  useApproveClubGroupRequestMutation,
  useCreateClubGroupMutation,
  useDeleteClubGroupMutation,
  useGetClubGroupMembersQuery,
  useGetClubGroupRequestsQuery,
  useGetClubGroupsQuery,
  useRejectClubGroupRequestMutation,
  useUpdateClubGroupMutation,
} from '@/features/club-console/api'
import { formatDate, formatNumber } from '@/features/club-console/lib'
import {
  createClubGroupInputSchema,
  type ClubGroup,
} from '@/features/club-console/schemas'

import { PersonCell, RadioList, SettingRow, runWithToast } from '../../../_components/club-ui'

const PAGE_SIZE = 20

/**
 * Club sub-groups (`/clubs/:id/groups/*`). Create, edit, delete, and review a group's
 * members and join requests. The backend lets the club owner, club admins and each
 * group's creator manage a group; anyone else gets a clear error from the API.
 */
export function GroupsTab({ clubId }: { clubId: string }) {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const { data, isLoading, isFetching, isError, error, refetch } = useGetClubGroupsQuery({
    clubId,
    page,
    search,
  })
  const [deleteGroup, deleteState] = useDeleteClubGroupMutation()
  const [editing, setEditing] = useState<ClubGroup | 'new' | null>(null)
  const [deleting, setDeleting] = useState<ClubGroup | null>(null)
  const [reviewing, setReviewing] = useState<ClubGroup | null>(null)

  const groups = data?.items ?? []
  const total = data?.pagination.total

  return (
    <section aria-label="Groups">
      <Toolbar
        search={
          <SearchInput
            value={search}
            onValueChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            debounceMs={300}
            placeholder="Search groups"
          />
        }
        actions={
          <Button size="sm" onClick={() => setEditing('new')}>
            <PlusIcon aria-hidden className="size-[18px]" />
            New group
          </Button>
        }
      />

      {isError ? (
        <ErrorState what="load groups" error={error} onRetry={refetch} retrying={isFetching} />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <Table aria-label="Club groups" aria-busy={isFetching}>
            <TableHeader>
              <TableRow>
                <TableHead>Group</TableHead>
                <TableHead numeric>Members</TableHead>
                <TableHead numeric className="hidden sm:table-cell">
                  Rides
                </TableHead>
                <TableHead className="hidden md:table-cell">Joining</TableHead>
                <TableHead className="hidden lg:table-cell">Created by</TableHead>
                <TableHead className="w-0">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeletonRows rows={4} columns={6} />
              ) : groups.length === 0 ? (
                <TableMessageRow colSpan={6}>
                  <EmptyState
                    bare
                    title={search ? `No groups match "${search}"` : 'No groups yet'}
                    description={
                      search
                        ? undefined
                        : 'Groups split a big club into crews, each with its own chat in the app.'
                    }
                  />
                </TableMessageRow>
              ) : (
                groups.map((group) => {
                  const actions: RowAction[] = [
                    { label: 'Members and requests', onSelect: () => setReviewing(group) },
                    { label: 'Edit group', onSelect: () => setEditing(group) },
                  ]
                  if (!group.isAnnouncement) {
                    actions.push({
                      label: 'Delete group',
                      destructive: true,
                      separated: true,
                      onSelect: () => setDeleting(group),
                    })
                  }
                  return (
                    <TableRow key={group.id}>
                      <TableCell className="whitespace-normal">
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <button
                            type="button"
                            onClick={() => setReviewing(group)}
                            className="flex w-fit flex-wrap items-center gap-2 rounded-xs text-left type-title-sm text-text-primary hover:underline hover:underline-offset-4"
                          >
                            {group.name}
                            {/* The badge only says something once the group is renamed. */}
                            {group.isAnnouncement && group.name !== 'Announcements' && (
                              <Badge tone="neutral" size="sm">
                                Announcements
                              </Badge>
                            )}
                          </button>
                          {group.description && (
                            <span className="type-caption line-clamp-2 text-text-secondary">
                              {group.description}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell numeric>{formatNumber(group._count?.members)}</TableCell>
                      <TableCell numeric className="hidden sm:table-cell">
                        {formatNumber(group._count?.rides)}
                      </TableCell>
                      <TableCell className="hidden text-text-secondary md:table-cell">
                        {group.isAnnouncement
                          ? group.postPolicy === 'ADMINS_ONLY'
                            ? 'Everyone · admins post'
                            : 'Everyone · all post'
                          : group.joinApprovalRequired
                            ? 'Approval'
                            : 'Open'}
                      </TableCell>
                      <TableCell className="hidden text-text-secondary lg:table-cell">
                        {group.creator?.name ?? '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <RowActions actions={actions} label={`Actions for ${group.name}`} />
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
          {(total ?? 0) > PAGE_SIZE && (
            <TablePagination
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              onPageChange={setPage}
              itemLabel="groups"
              loading={isFetching}
            />
          )}
        </Card>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent size="form">
          {editing && (
            <GroupForm
              key={editing === 'new' ? 'new' : editing.id}
              clubId={clubId}
              group={editing === 'new' ? null : editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Sheet open={!!reviewing} onOpenChange={(open) => !open && setReviewing(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-[420px]">
          {reviewing && <GroupReview key={reviewing.id} clubId={clubId} group={reviewing} />}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'this group'}?`}
        description="The group and its chat are removed for every member. Club membership is not affected."
        confirmLabel="Delete group"
        destructive
        loading={deleteState.isLoading}
        onConfirm={async () => {
          if (!deleting) return
          const ok = await runWithToast(
            () => deleteGroup({ clubId, groupId: deleting.id }).unwrap(),
            { success: 'Group deleted', error: "Couldn't delete the group" },
          )
          if (ok) setDeleting(null)
        }}
      />
    </section>
  )
}

function GroupForm({
  clubId,
  group,
  onDone,
}: {
  clubId: string
  group: ClubGroup | null
  onDone: () => void
}) {
  const [name, setName] = useState(group?.name ?? '')
  const [description, setDescription] = useState(group?.description ?? '')
  const [approval, setApproval] = useState(group?.joinApprovalRequired ?? true)
  const [postPolicy, setPostPolicy] = useState<'ALL' | 'ADMINS_ONLY'>(group?.postPolicy ?? 'ALL')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [createGroup, createState] = useCreateClubGroupMutation()
  const [updateGroup, updateState] = useUpdateClubGroupMutation()
  const announcement = !!group?.isAnnouncement

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = createClubGroupInputSchema.safeParse({
      name,
      description: description.trim() || undefined,
      joinApprovalRequired: approval,
    })
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message
      setErrors(next)
      return
    }
    const ok = await runWithToast(
      () =>
        group
          ? updateGroup({
              clubId,
              groupId: group.id,
              data: {
                name: parsed.data.name,
                description: parsed.data.description ?? null,
                ...(announcement ? { postPolicy } : { joinApprovalRequired: approval }),
              },
            }).unwrap()
          : createGroup({ clubId, data: parsed.data }).unwrap(),
      group
        ? { success: 'Group updated', error: "Couldn't update the group" }
        : { success: 'Group created', error: "Couldn't create the group" },
    )
    if (ok) onDone()
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{group ? `Edit ${group.name}` : 'New group'}</DialogTitle>
        <DialogDescription>
          {group
            ? 'Changes show for every member of the group.'
            : 'You become the group admin and its first member.'}
        </DialogDescription>
      </DialogHeader>
      <FormField label="Name" error={errors.name}>
        <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
      </FormField>
      <FormField label="Description" optional error={errors.description}>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
          rows={3}
        />
      </FormField>
      {announcement ? (
        <RadioList
          name="postPolicy"
          legend="Who can post"
          value={postPolicy}
          onChange={setPostPolicy}
          options={[
            { value: 'ADMINS_ONLY', label: 'Admins only', description: 'Members read and react.' },
            { value: 'ALL', label: 'Every member' },
          ]}
        />
      ) : (
        <SettingRow
          title="Approve new members"
          description="Members ask to join and a group admin approves them."
          htmlFor="group-approval"
        >
          <Switch id="group-approval" checked={approval} onCheckedChange={setApproval} />
        </SettingRow>
      )}
      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={createState.isLoading || updateState.isLoading}>
          {group ? 'Save group' : 'Create group'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function GroupReview({ clubId, group }: { clubId: string; group: ClubGroup }) {
  const args = { clubId, groupId: group.id }
  const members = useGetClubGroupMembersQuery(args)
  const requests = useGetClubGroupRequestsQuery(args, { skip: group.isAnnouncement })
  const [approve] = useApproveClubGroupRequestMutation()
  const [reject] = useRejectClubGroupRequestMutation()
  const [busy, setBusy] = useState<string | null>(null)

  const decide = async (userId: string, name: string, action: 'approve' | 'reject') => {
    setBusy(userId)
    await runWithToast(
      () => (action === 'approve' ? approve : reject)({ ...args, userId }).unwrap(),
      action === 'approve'
        ? { success: `${name} joined ${group.name}`, error: "Couldn't approve the request" }
        : { success: 'Request declined', error: "Couldn't decline the request" },
    )
    setBusy(null)
  }

  const pending = requests.data ?? []
  // The loaded list, so the count moves when a request is approved in this sheet.
  const memberCount = members.data?.members.length ?? group._count?.members

  return (
    <div className="flex flex-col gap-6 px-5 pb-6">
      <SheetHeader className="px-0">
        <SheetTitle>{group.name}</SheetTitle>
        <SheetDescription>
          {formatNumber(memberCount)} {memberCount === 1 ? 'member' : 'members'}
          {group.isAnnouncement ? ' · every club member is in Announcements' : ''}
        </SheetDescription>
      </SheetHeader>

      {!group.isAnnouncement && (
        <section aria-labelledby="group-requests-heading">
          <SectionHeader id="group-requests-heading" title="Join requests" as="h3" />
          {requests.isError ? (
            <ErrorState
              variant="inline"
              what="load requests"
              error={requests.error}
              onRetry={requests.refetch}
              retrying={requests.isFetching}
            />
          ) : requests.isLoading ? (
            <Skeleton className="h-14 w-full" />
          ) : pending.length === 0 ? (
            <p className="type-body-dense text-text-secondary">No pending requests.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-hairline">
              {pending.map((r) => {
                const name = r.user.name || 'Rider'
                return (
                  <li key={r.id} className="flex flex-col gap-2 py-3">
                    <PersonCell
                      id={r.user.id}
                      name={r.user.name}
                      avatar={r.user.avatar}
                      caption={`Asked ${formatDate(r.createdAt)}`}
                    />
                    {r.message && (
                      <p className="type-body-dense text-text-primary">{r.message}</p>
                    )}
                    <div className="flex gap-2">
                      <Button
                        size="xs"
                        variant="outline"
                        disabled={busy === r.userId}
                        onClick={() => decide(r.userId, name, 'reject')}
                      >
                        Decline
                      </Button>
                      <Button
                        size="xs"
                        variant="secondary"
                        loading={busy === r.userId}
                        onClick={() => decide(r.userId, name, 'approve')}
                      >
                        Approve
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="group-members-heading">
        <SectionHeader id="group-members-heading" title="Members" as="h3" />
        {members.isError ? (
          <ErrorState
            variant="inline"
            what="load members"
            error={members.error}
            onRetry={members.refetch}
            retrying={members.isFetching}
          />
        ) : members.isLoading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : (members.data?.members.length ?? 0) === 0 ? (
          <p className="type-body-dense text-text-secondary">No members.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-hairline">
            {members.data!.members.map((m) => (
              <li key={m.userId} className="py-2.5">
                <PersonCell
                  id={m.user.id}
                  name={m.user.name}
                  avatar={m.user.avatar}
                  caption={m.isCreator ? 'Group admin' : `Joined ${formatDate(m.joinedAt)}`}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
