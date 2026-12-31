'use client'

import { useMemo, useState } from 'react'
import { ShieldCheckIcon, UserMinusIcon, UserPlusIcon } from '@phosphor-icons/react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
import { FieldMessage, FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/components/ui/sonner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  RowActions,
  SearchInput,
  SectionHeader,
  StatStrip,
  TableMessageRow,
  TableSkeletonRows,
  Toolbar,
  describeError,
  type RowAction,
} from '@/components/patterns'
import { useAdminViewer } from '@/components/admin/admin-viewer'
import type { AdminUserRecord } from '@/entities/admin/model'
import {
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useUpdateUserMutation,
  useUpdateUserRoleMutation,
} from '@/features/admin/api'
import {
  TEAM_ROLES,
  highestTeamRole,
  roleLabel,
  rolesEditableInForm,
  type AssignableUserRole,
  type TeamRole,
} from '@/features/admin/access'
import { initials } from '@/shared/lib/initials'

/** The backend caps `limit` at 100; the team is far smaller, but say so if it ever isn't. */
const TEAM_LIMIT = 100

/** What each level can actually do, from the backend guards (requireAdmin / requireSuperAdmin). */
const LEVELS: { role: TeamRole; access: string; can: string }[] = [
  {
    role: 'ADMIN',
    access: 'Full console',
    can: 'Everything Co-admins can, plus platform stats, settings, branding, monitoring, roles, deleting accounts, granting team roles and deciding account recoveries.',
  },
  {
    role: 'CO_ADMIN',
    access: 'Moderation',
    can: 'Users (not other team members), approvals, reports, clubs, rides, brands and the marketplace. No platform stats, settings or role changes.',
  },
  {
    role: 'MODERATOR',
    access: 'None yet',
    can: 'Every admin API rejects this role today, so moderators can’t open the console. Treat it as reserved.',
  },
]

type Pending =
  | { kind: 'remove'; user: AdminUserRecord; role: TeamRole }
  | null

const nameOf = (u: AdminUserRecord) => u.name || u.email || 'this member'

export default function AdminTeamPage() {
  const viewer = useAdminViewer()
  const admins = useGetUsersQuery({ role: 'ADMIN', limit: TEAM_LIMIT })
  const coAdmins = useGetUsersQuery({ role: 'CO_ADMIN', limit: TEAM_LIMIT })
  const moderators = useGetUsersQuery({ role: 'MODERATOR', limit: TEAM_LIMIT })
  const queries = [admins, coAdmins, moderators]
  const loading = queries.some((q) => q.isLoading)
  const fetching = queries.some((q) => q.isFetching)
  const failed = queries.find((q) => q.isError)

  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [pending, setPending] = useState<Pending>(null)
  const [updateUser, { isLoading: removing }] = useUpdateUserMutation()

  const members = useMemo(() => {
    const byId = new Map<string, AdminUserRecord>()
    for (const q of [admins, coAdmins, moderators])
      for (const u of q.data?.items ?? []) byId.set(u.id, u)
    return [...byId.values()].sort(
      (a, b) =>
        TEAM_ROLES.indexOf(highestTeamRole(a.roles) ?? 'MODERATOR') -
          TEAM_ROLES.indexOf(highestTeamRole(b.roles) ?? 'MODERATOR') ||
        nameOf(a).localeCompare(nameOf(b)),
    )
  }, [admins, coAdmins, moderators])

  const shown = members.filter((m) => {
    const q = search.trim().toLowerCase()
    return !q || nameOf(m).toLowerCase().includes(q) || m.email?.toLowerCase().includes(q)
  })
  const capped = queries.some((q) => (q.data?.pagination.total ?? 0) > TEAM_LIMIT)

  const removeRole = async () => {
    if (!pending) return
    const remaining = pending.user.roles
      .map((r) => r.toUpperCase())
      .filter((r) => r !== pending.role) as AssignableUserRole[]
    try {
      await updateUser({
        userId: pending.user.id,
        data: { roles: remaining.length ? remaining : ['RIDER'] },
      }).unwrap()
      toast.success(`${roleLabel(pending.role)} role removed from ${nameOf(pending.user)}`)
      setPending(null)
    } catch (err) {
      toast.error('Couldn’t remove the role', { description: describeError(err).message })
    }
  }

  const columns = viewer.isSuperAdmin ? 4 : 3

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Team"
        description={
          viewer.isSuperAdmin
            ? 'Accounts holding a platform role. Granting or removing a role takes effect on their next request.'
            : 'Accounts holding a platform role. Only super admins can grant or remove these roles.'
        }
        actions={
          viewer.isSuperAdmin ? (
            <Button onClick={() => setAddOpen(true)}>
              <UserPlusIcon size={18} aria-hidden />
              Add member
            </Button>
          ) : undefined
        }
      />

      <StatStrip
        items={[
          { key: 'a', label: 'Admins', value: admins.isError ? null : admins.data?.pagination.total, loading: admins.isLoading },
          { key: 'c', label: 'Co-admins', value: coAdmins.isError ? null : coAdmins.data?.pagination.total, loading: coAdmins.isLoading },
          { key: 'm', label: 'Moderators', value: moderators.isError ? null : moderators.data?.pagination.total, loading: moderators.isLoading },
        ]}
      />

      <div>
        <Toolbar
          search={
            <SearchInput value={search} onValueChange={setSearch} placeholder="Filter by name or email" />
          }
        />
        <Card padding="none" className="gap-0 overflow-hidden">
          <div className="overflow-x-auto">
            <Table aria-busy={fetching || undefined}>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead className="hidden sm:table-cell">Console access</TableHead>
                  {viewer.isSuperAdmin && (
                    <TableHead className="w-12">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableSkeletonRows
                    rows={4}
                    columns={columns}
                    // Console access is hidden on phones, so its placeholder is too.
                    columnClassNames={[undefined, undefined, 'hidden sm:table-cell']}
                  />
                ) : failed ? (
                  <TableMessageRow colSpan={columns}>
                    <ErrorState
                      variant="inline"
                      what="load the team"
                      error={failed.error}
                      onRetry={() => queries.forEach((q) => void q.refetch())}
                      retrying={fetching}
                    />
                  </TableMessageRow>
                ) : shown.length === 0 ? (
                  <TableMessageRow colSpan={columns}>
                    <EmptyState
                      bare
                      title={search ? 'No members match' : 'No team members yet'}
                      description={search ? 'Try another name or email.' : undefined}
                    />
                  </TableMessageRow>
                ) : (
                  shown.map((m) => {
                    const top = highestTeamRole(m.roles)!
                    const teamRoles = TEAM_ROLES.filter((r) =>
                      m.roles.map((x) => x.toUpperCase()).includes(r),
                    )
                    const self = m.id === viewer.id
                    const editable = rolesEditableInForm(m.roles)
                    const actions: RowAction[] = self
                      ? []
                      : teamRoles.map((r) => ({
                          label: `Remove ${roleLabel(r).toLowerCase()} role`,
                          icon: UserMinusIcon,
                          destructive: true,
                          disabled: !editable,
                          onSelect: () => setPending({ kind: 'remove', user: m, role: r }),
                        }))
                    return (
                      <TableRow key={m.id}>
                        <TableCell primary>
                          <div className="flex min-h-11 items-center gap-3">
                            <Avatar className="size-8">
                              {m.image && <AvatarImage src={m.image} alt="" />}
                              <AvatarFallback className="text-xs">{initials(m.name || m.email)}</AvatarFallback>
                            </Avatar>
                            <span className="min-w-0">
                              <span className="block truncate type-title-sm text-text-primary">
                                {m.name || 'No name'}
                                {self && <span className="font-sans font-normal text-text-muted"> (you)</span>}
                              </span>
                              <span className="block truncate type-caption text-text-muted">{m.email ?? '—'}</span>
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone={top === 'ADMIN' ? 'brand' : 'neutral'} size="sm">
                              {roleLabel(top)}
                            </Badge>
                            {teamRoles.length > 1 && (
                              <span className="type-caption text-text-muted">
                                also {teamRoles.filter((r) => r !== top).map(roleLabel).join(', ')}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="hidden text-text-secondary sm:table-cell">
                          {LEVELS.find((l) => l.role === top)?.access}
                        </TableCell>
                        {viewer.isSuperAdmin && (
                          <TableCell className="text-right">
                            <RowActions actions={actions} label={`Actions for ${nameOf(m)}`} />
                          </TableCell>
                        )}
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
        {capped && (
          <p className="mt-2 type-caption text-text-muted">
            Showing the first {TEAM_LIMIT} accounts per role.
          </p>
        )}
      </div>

      <section className="flex flex-col">
        <SectionHeader
          title="What each level can do"
          description="Taken from the API’s own role checks, not a policy document."
        />
        <Card padding="none" className="gap-0">
          <dl className="divide-y divide-hairline">
            {LEVELS.map((l) => (
              <div key={l.role} className="grid gap-1 p-4 sm:grid-cols-[10rem_1fr] sm:gap-4">
                <dt className="flex items-center gap-2 type-title-sm text-text-primary">
                  {l.role === 'ADMIN' && (
                    <ShieldCheckIcon size={18} className="text-text-muted" aria-hidden />
                  )}
                  {roleLabel(l.role)}
                </dt>
                <dd className="type-body-dense text-text-secondary">{l.can}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </section>

      {viewer.isSuperAdmin && addOpen && (
        <AddMemberDialog open onOpenChange={setAddOpen} />
      )}

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        destructive
        loading={removing}
        title={pending ? `Remove the ${roleLabel(pending.role).toLowerCase()} role?` : ''}
        description={
          pending
            ? `${nameOf(pending.user)} keeps their other roles${
                pending.user.roles.length <= 1 ? ' and becomes a Rider' : ''
              }. They lose this level’s console access on their next request.`
            : undefined
        }
        confirmLabel="Remove role"
        onConfirm={removeRole}
      />
    </div>
  )
}

function AddMemberDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [email, setEmail] = useState('')
  const [level, setLevel] = useState<TeamRole>('CO_ADMIN')
  const [error, setError] = useState<string | null>(null)
  const [findUsers, { isFetching: finding }] = useLazyGetUsersQuery()
  const [grantRole, { isLoading: granting }] = useUpdateUserRoleMutation()
  const busy = finding || granting

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const address = email.trim().toLowerCase()
    if (!address) return setError('Enter the email of an existing account.')
    setError(null)
    try {
      const res = await findUsers({ search: address, limit: 10 }).unwrap()
      const user = res.items.find((u) => u.email?.toLowerCase() === address)
      if (!user) return setError('No account uses that email. They need to sign up first.')
      if (user.roles.map((r) => r.toUpperCase()).includes(level)) {
        return setError(`${user.name || address} is already a ${roleLabel(level).toLowerCase()}.`)
      }
      await grantRole({ userId: user.id, role: level }).unwrap()
      toast.success(`${user.name || address} is now a ${roleLabel(level).toLowerCase()}`)
      onOpenChange(false)
    } catch (err) {
      setError(describeError(err).message ?? 'Couldn’t add the member. Try again.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (!busy ? onOpenChange(o) : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add team member</DialogTitle>
          <DialogDescription>
            Grants a platform role to an existing account. Their other roles stay as they are.
          </DialogDescription>
        </DialogHeader>
        <form id="add-member" onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <FormField label="Email" error={error ?? undefined}>
            <Input
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError(null)
              }}
            />
          </FormField>
          <div className="flex flex-col gap-[7px]">
            <Label htmlFor="team-level">Level</Label>
            <Select value={level} onValueChange={(v) => setLevel(v as TeamRole)}>
              <SelectTrigger id="team-level" aria-describedby="team-level-hint">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TEAM_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {roleLabel(r)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldMessage id="team-level-hint">
              {LEVELS.find((l) => l.role === level)?.can}
            </FieldMessage>
          </div>
        </form>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="add-member" loading={busy} loadingText="Adding">
            Add member
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
