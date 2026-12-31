'use client'

import { useMemo, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { UserPlusIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/components/ui/sonner'
import { ConfirmDialog, PageHeader, SearchInput, Toolbar, describeError } from '@/components/patterns'
import { ExportCsvButton } from '@/components/admin/export-csv-button'
import { useAdminViewer } from '@/components/admin/admin-viewer'
import type { AdminUserRecord } from '@/entities/admin/model'
import {
  useCreateUserMutation,
  useDeleteUserMutation,
  useGetUserByIdQuery,
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useUpdateUserMutation,
  useUpdateUserStatusMutation,
} from '@/features/admin/api'
import {
  assignableRolesFor,
  canManageUser,
  roleLabel,
  rolesEditableInForm,
} from '@/features/admin/access'
import { EXPORT_PAGE_SIZE } from '@/features/admin/csv-export'
import type { UserFilters } from '@/features/admin/schemas'

import {
  EMPTY_FORM,
  ROLE_FILTER_OPTIONS,
  USERS_PAGE_SIZE,
  USER_CSV_COLUMNS,
  formFromUser,
  sameRoles,
  type StatusFilter,
  type UserFormData,
  type UserFormErrors,
} from './_lib/constants'
import { UserDetailSheet } from './_components/user-detail-sheet'
import { UserFormDialog } from './_components/user-form-dialog'
import { UserStats } from './_components/user-stats'
import { UserTable } from './_components/user-table'

type FormState =
  | { mode: 'create'; key: number }
  | { mode: 'edit'; key: number; user: AdminUserRecord }
  | null

type Pending =
  | { kind: 'status'; user: AdminUserRecord; status: 'active' | 'pending' }
  | { kind: 'delete'; user: AdminUserRecord }
  | null

const displayName = (u: AdminUserRecord) => u.name || u.username || u.email || 'this user'

/** Roles the edit form has no tick box for (custom roles, super admin). */
const otherRoles = (roles: readonly string[]) => roles.filter((r) => !rolesEditableInForm([r]))

function fieldErrorsFrom(err: unknown): UserFormErrors | undefined {
  const fe = (err as { fieldErrors?: Record<string, string[]> } | undefined)?.fieldErrors
  if (!fe) return undefined
  return Object.fromEntries(Object.entries(fe).map(([k, v]) => [k, v?.[0]])) as UserFormErrors
}

export default function AdminUsersPage() {
  const viewer = useAdminViewer()
  const pathname = usePathname()
  const params = useSearchParams()

  // `?q=` comes from the header search; `?user=` opens one account's detail panel.
  const [search, setSearch] = useState(() => params.get('q') ?? '')
  const [role, setRole] = useState<string>('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)
  const detailId = params.get('user')
  // Follow a new `?q=` from the header search while already on this page.
  const urlQ = params.get('q')
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ)
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ)
    if (urlQ !== null) {
      setSearch(urlQ)
      setPage(1)
    }
  }

  const [form, setForm] = useState<FormState>(null)
  const [serverErrors, setServerErrors] = useState<UserFormErrors | undefined>()
  const [pending, setPending] = useState<Pending>(null)

  const filters = useMemo<UserFilters>(
    () => ({
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(role !== 'all' ? { role } : {}),
      ...(status !== 'all' ? { status } : {}),
    }),
    [search, role, status],
  )
  const filtered = Object.keys(filters).length > 0

  const list = useGetUsersQuery({ ...filters, page, limit: USERS_PAGE_SIZE })
  const [fetchUsers] = useLazyGetUsersQuery()
  const detail = useGetUserByIdQuery(detailId ?? '', { skip: !detailId })

  const [createUser, { isLoading: creating }] = useCreateUserMutation()
  const [updateUser, { isLoading: updating }] = useUpdateUserMutation()
  const [updateStatus, { isLoading: statusSaving }] = useUpdateUserStatusMutation()
  const [deleteUser, { isLoading: deleting }] = useDeleteUserMutation()

  const users = list.data?.items ?? []
  const roleOptions = assignableRolesFor(viewer.roles)

  const setFilter = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v)
    setPage(1)
  }

  const setDetail = (id: string | null) => {
    const next = new URLSearchParams(params.toString())
    if (id) next.set('user', id)
    else next.delete('user')
    const qs = next.toString()
    // Only the address changes: router.replace would wait for a server round trip first.
    window.history.replaceState(null, '', qs ? `${pathname}?${qs}` : pathname)
  }

  const permissionsFor = (u: AdminUserRecord) => ({
    canManage: canManageUser(viewer.roles, u.roles),
    canDelete: viewer.isSuperAdmin && u.id !== viewer.id,
  })

  const openEdit = (user: AdminUserRecord) => {
    setServerErrors(undefined)
    setForm({ mode: 'edit', key: Date.now(), user })
  }

  // `data` keeps the last account while the next one loads, so the panel and its actions read
  // the one that was asked for. Closing has no id: the last one stays while the panel leaves.
  const account = detail.currentData
  const detailRecord: AdminUserRecord | undefined =
    users.find((u) => u.id === detailId) ??
    (account
      ? {
          ...account,
          ridesCompleted: account.rideStats?.totalRides ?? null,
          lastActive: account.lastActive ?? undefined,
          _count: {
            createdRides: account.counts.createdRides,
            createdClubs: account.counts.createdClubs,
          },
        }
      : undefined)

  const submitForm = async (data: UserFormData) => {
    if (!form) return
    setServerErrors(undefined)
    const opt = (v: string) => v.trim() || undefined
    try {
      if (form.mode === 'create') {
        await createUser({
          email: data.email.trim(),
          name: opt(data.name),
          username: opt(data.username),
          phone: opt(data.phone),
          bio: opt(data.bio),
          location: opt(data.location),
          roles: data.roles,
        }).unwrap()
        toast.success(`Added ${data.name.trim() || data.email.trim()}`)
      } else {
        const editable = rolesEditableInForm(form.user.roles)
        const rolesChanged = editable && !sameRoles(form.user.roles, data.roles)
        await updateUser({
          userId: form.user.id,
          data: {
            email: data.email.trim(),
            name: opt(data.name),
            username: opt(data.username),
            phone: data.phone.trim() || null,
            bio: data.bio.trim() || null,
            location: data.location.trim() || null,
            ...(rolesChanged ? { roles: data.roles } : {}),
          },
        }).unwrap()
        toast.success(`Saved ${displayName(form.user)}`)
      }
      setForm(null)
    } catch (err) {
      setServerErrors(fieldErrorsFrom(err))
      toast.error(form.mode === 'create' ? 'Couldn’t add the user' : 'Couldn’t save changes', {
        description: describeError(err).message,
      })
    }
  }

  const confirmPending = async () => {
    if (!pending) return
    try {
      if (pending.kind === 'status') {
        await updateStatus({ userId: pending.user.id, status: pending.status }).unwrap()
        toast.success(`${displayName(pending.user)} is now ${pending.status}`)
      } else {
        await deleteUser(pending.user.id).unwrap()
        if (detailId === pending.user.id) setDetail(null)
        toast.success(`Deleted ${displayName(pending.user)}`)
      }
      setPending(null)
    } catch (err) {
      toast.error(
        pending.kind === 'status' ? 'Couldn’t change the status' : 'Couldn’t delete the user',
        { description: describeError(err).message },
      )
    }
  }

  const editUser = form?.mode === 'edit' ? form.user : null
  const editRolesEditable = editUser ? rolesEditableInForm(editUser.roles) : true

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Users"
        description="Every Revvie account. Status is the backend’s active or pending, which follows email verification; there is no suspend or ban state yet."
        actions={
          <>
            <ExportCsvButton
              what="users"
              columns={USER_CSV_COLUMNS}
              fetchPage={(p) =>
                fetchUsers({ ...filters, page: p, limit: EXPORT_PAGE_SIZE }).unwrap()
              }
              disabled={list.isError}
            />
            <Button
              onClick={() => {
                setServerErrors(undefined)
                setForm({ mode: 'create', key: Date.now() })
              }}
            >
              <UserPlusIcon size={18} aria-hidden />
              Add user
            </Button>
          </>
        }
      />

      <UserStats />

      <div>
        <Toolbar
          search={
            <SearchInput
              value={search}
              onValueChange={setFilter(setSearch)}
              debounceMs={300}
              placeholder="Search name, username or email"
            />
          }
          filters={
            <>
              <Select value={role} onValueChange={setFilter(setRole)}>
                <SelectTrigger className="w-44" aria-label="Filter by role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All roles</SelectItem>
                  {ROLE_FILTER_OPTIONS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {roleLabel(r)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={status} onValueChange={setFilter((v: string) => setStatus(v as StatusFilter))}>
                <SelectTrigger className="w-40" aria-label="Filter by status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </>
          }
        />

        <UserTable
          users={users}
          loading={list.isLoading}
          fetching={list.isFetching}
          error={list.isError ? list.error : undefined}
          onRetry={() => void list.refetch()}
          filtered={filtered}
          onClearFilters={() => {
            setSearch('')
            setRole('all')
            setStatus('all')
            setPage(1)
          }}
          page={page}
          pageSize={USERS_PAGE_SIZE}
          total={list.data?.pagination.total}
          onPageChange={setPage}
          permissionsFor={permissionsFor}
          onView={(u) => setDetail(u.id)}
          onEdit={openEdit}
          onSetStatus={(user, s) => setPending({ kind: 'status', user, status: s })}
          onDelete={(user) => setPending({ kind: 'delete', user })}
        />
      </div>

      <UserDetailSheet
        open={!!detailId}
        onOpenChange={(o) => !o && setDetail(null)}
        details={detailId ? account : detail.data}
        loading={!!detailId && !account && !detail.isError}
        error={detail.isError ? detail.error : undefined}
        onRetry={() => void detail.refetch()}
        retrying={detail.isFetching}
        canEdit={!!detailRecord && canManageUser(viewer.roles, detailRecord.roles)}
        onEdit={() => detailRecord && openEdit(detailRecord)}
      />

      {form && (
        <UserFormDialog
          key={form.key}
          mode={form.mode}
          open
          onOpenChange={(o) => !o && setForm(null)}
          initial={editUser ? formFromUser(editUser) : EMPTY_FORM}
          roleOptions={roleOptions}
          rolesEditable={editRolesEditable}
          rolesNote={
            editUser && !editRolesEditable
              ? `This account also holds ${otherRoles(editUser.roles).map(roleLabel).join(', ')}, which this form can’t set. Change its roles on the Roles page.`
              : undefined
          }
          saving={creating || updating}
          serverErrors={serverErrors}
          onSubmit={submitForm}
        />
      )}

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        destructive={pending?.kind === 'delete'}
        loading={statusSaving || deleting}
        title={
          pending?.kind === 'delete'
            ? `Delete ${displayName(pending.user)}?`
            : pending
              ? `Set ${displayName(pending.user)} to ${pending.status}?`
              : ''
        }
        description={
          pending?.kind === 'delete'
            ? 'The account is removed for good. This can’t be undone.'
            : pending?.status === 'active'
              ? 'Marks the email address as verified.'
              : 'Marks the email address as not verified.'
        }
        confirmLabel={
          pending?.kind === 'delete' ? 'Delete user' : pending?.status === 'active' ? 'Set active' : 'Set pending'
        }
        onConfirm={confirmPending}
      />
    </div>
  )
}
