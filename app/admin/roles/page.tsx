'use client'

import { useMemo, useState } from 'react'
import {
  EyeIcon,
  LockSimpleIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  UserGearIcon,
} from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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
  StatStrip,
  TableMessageRow,
  TableSkeletonRows,
  Toolbar,
  describeError,
  type RowAction,
} from '@/components/patterns'
import type { AdminPermission, AdminRole, AdminUserRecord } from '@/entities/admin/model'
import {
  useAssignUserRolesMutation,
  useCreateAdminRoleMutation,
  useDeleteAdminRoleMutation,
  useGetAdminPermissionsQuery,
  useGetAdminRolesQuery,
  useLazyGetUsersQuery,
  useUpdateAdminRoleMutation,
} from '@/features/admin/api'
import { roleLabel } from '@/features/admin/access'

const SCOPES = ['GLOBAL', 'BUSINESS'] as const
const SCOPE_LABEL: Record<string, string> = { GLOBAL: 'Platform', BUSINESS: 'Brand', CLUB: 'Club' }
const COLUMNS = 5
// The header's show/hide classes, so loading placeholders hide with their column.
const COLUMN_CLASSES = [undefined, 'hidden sm:table-cell', undefined, 'hidden md:table-cell']

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

type RoleDialog = { mode: 'create' | 'edit' | 'view'; role?: AdminRole; key: number } | null

/**
 * Roles and permissions (super admins; the shell blocks co-admins). Backed by
 * `GET/POST/PATCH/DELETE /admin/roles`, `GET /admin/permissions` and
 * `POST /admin/users/:id/roles`. System roles are read-only.
 */
export default function AdminRolesPage() {
  const roles = useGetAdminRolesQuery()
  const perms = useGetAdminPermissionsQuery()
  const [deleteRole, { isLoading: deleting }] = useDeleteAdminRoleMutation()

  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState<RoleDialog>(null)
  const [toDelete, setToDelete] = useState<AdminRole | null>(null)
  const [assignOpen, setAssignOpen] = useState(false)

  const all = useMemo(() => roles.data?.roles ?? [], [roles.data])
  const permissions = useMemo(() => perms.data?.permissions ?? [], [perms.data])
  const q = search.trim().toLowerCase()
  const shown = all.filter(
    (r) => !q || r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q),
  )
  const customCount = all.filter((r) => !r.isSystem).length

  const handleDelete = async () => {
    if (!toDelete) return
    try {
      await deleteRole(toDelete.id).unwrap()
      toast.success(`Deleted ${toDelete.name}`)
      setToDelete(null)
    } catch (err) {
      toast.error('Couldn’t delete the role', { description: describeError(err).message })
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Roles"
        description="Platform and brand roles, the permissions they grant, and who holds them."
        actions={
          <>
            <Button variant="secondary" onClick={() => setAssignOpen(true)} disabled={roles.isError}>
              <UserGearIcon size={18} aria-hidden />
              Assign roles
            </Button>
            <Button
              onClick={() => setDialog({ mode: 'create', key: Date.now() })}
              disabled={perms.isError}
            >
              <PlusIcon size={18} aria-hidden />
              New role
            </Button>
          </>
        }
      />

      <StatStrip
        items={[
          { key: 'r', label: 'Roles', value: roles.isError ? null : roles.data ? all.length : undefined, loading: roles.isLoading },
          { key: 'c', label: 'Custom roles', value: roles.isError ? null : roles.data ? customCount : undefined, loading: roles.isLoading },
          { key: 'p', label: 'Permissions', value: perms.isError ? null : perms.data ? permissions.length : undefined, loading: perms.isLoading },
        ]}
      />

      {perms.isError && (
        <ErrorState
          variant="banner"
          what="load permissions"
          error={perms.error}
          onRetry={() => void perms.refetch()}
          retrying={perms.isFetching}
        />
      )}

      <div>
        <Toolbar
          search={<SearchInput value={search} onValueChange={setSearch} placeholder="Filter by name or slug" />}
        />
        <Card padding="none" className="gap-0 overflow-hidden">
          <div className="overflow-x-auto">
            <Table aria-busy={roles.isFetching || undefined}>
              <TableHeader>
                <TableRow>
                  <TableHead>Role</TableHead>
                  <TableHead className="hidden sm:table-cell">Scope</TableHead>
                  <TableHead numeric>Users</TableHead>
                  <TableHead numeric className="hidden md:table-cell">
                    Permissions
                  </TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.isLoading ? (
                  <TableSkeletonRows rows={6} columns={COLUMNS} columnClassNames={COLUMN_CLASSES} />
                ) : roles.isError ? (
                  <TableMessageRow colSpan={COLUMNS}>
                    <ErrorState
                      variant="inline"
                      what="load roles"
                      error={roles.error}
                      onRetry={() => void roles.refetch()}
                      retrying={roles.isFetching}
                    />
                  </TableMessageRow>
                ) : shown.length === 0 ? (
                  <TableMessageRow colSpan={COLUMNS}>
                    <EmptyState bare title={q ? 'No roles match' : 'No roles yet'} />
                  </TableMessageRow>
                ) : (
                  shown.map((role) => {
                    const actions: RowAction[] = role.isSystem
                      ? [
                          {
                            label: 'View permissions',
                            icon: EyeIcon,
                            onSelect: () => setDialog({ mode: 'view', role, key: Date.now() }),
                          },
                        ]
                      : [
                          {
                            label: 'Edit',
                            icon: PencilSimpleIcon,
                            disabled: perms.isError,
                            onSelect: () => setDialog({ mode: 'edit', role, key: Date.now() }),
                          },
                          {
                            label: 'Delete role',
                            icon: TrashIcon,
                            destructive: true,
                            separated: true,
                            onSelect: () => setToDelete(role),
                          },
                        ]
                    return (
                      <TableRow key={role.id}>
                        <TableCell primary className="sm:max-w-[22rem]">
                          <span className="flex items-center gap-2">
                            <span className="truncate type-title-sm text-text-primary">{role.name}</span>
                            {role.isSystem && (
                              <span className="inline-flex items-center gap-1 type-caption text-text-muted">
                                <LockSimpleIcon size={14} aria-hidden />
                                System
                              </span>
                            )}
                          </span>
                          <span className="block truncate type-caption text-text-muted">
                            <span className="font-mono">{role.slug}</span>
                            {role.description ? ` · ${role.description}` : ''}
                          </span>
                        </TableCell>
                        <TableCell className="hidden text-text-secondary sm:table-cell">
                          {SCOPE_LABEL[role.scope] ?? roleLabel(role.scope)}
                        </TableCell>
                        <TableCell numeric>{role.userCount.toLocaleString('en-IN')}</TableCell>
                        <TableCell numeric className="hidden md:table-cell">
                          {role.permissions.length}
                        </TableCell>
                        <TableCell className="text-right">
                          <RowActions actions={actions} label={`Actions for ${role.name}`} />
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      {dialog && (
        <RoleFormDialog
          key={dialog.key}
          mode={dialog.mode}
          role={dialog.role}
          permissions={permissions}
          onClose={() => setDialog(null)}
        />
      )}

      {assignOpen && (
        <AssignRolesDialog
          roles={all.filter((r) => r.scope === 'GLOBAL')}
          onClose={() => setAssignOpen(false)}
        />
      )}

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        destructive
        loading={deleting}
        title={toDelete ? `Delete ${toDelete.name}?` : ''}
        description={
          toDelete
            ? `${toDelete.userCount.toLocaleString('en-IN')} ${
                toDelete.userCount === 1 ? 'account loses' : 'accounts lose'
              } this role and its permissions. This can’t be undone.`
            : undefined
        }
        confirmLabel="Delete role"
        onConfirm={handleDelete}
      />
    </div>
  )
}

function groupByCategory(permissions: AdminPermission[]) {
  const groups = new Map<string, AdminPermission[]>()
  for (const p of permissions) {
    const cat = p.category || 'General'
    groups.set(cat, [...(groups.get(cat) ?? []), p])
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))
}

function RoleFormDialog({
  mode,
  role,
  permissions,
  onClose,
}: {
  mode: 'create' | 'edit' | 'view'
  role?: AdminRole
  permissions: AdminPermission[]
  onClose: () => void
}) {
  const readOnly = mode === 'view'
  const [name, setName] = useState(role?.name ?? '')
  const [description, setDescription] = useState(role?.description ?? '')
  const [scope, setScope] = useState<string>(role?.scope ?? 'GLOBAL')
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(role?.permissions.map((p) => p.code) ?? []),
  )
  const [error, setError] = useState<string | null>(null)
  const [createRole, { isLoading: creating }] = useCreateAdminRoleMutation()
  const [updateRole, { isLoading: updating }] = useUpdateAdminRoleMutation()
  const saving = creating || updating

  // System roles may hold codes the permission registry no longer lists; show them too.
  const known = new Set(permissions.map((p) => p.code))
  const orphans: AdminPermission[] = (role?.permissions ?? [])
    .filter((p) => !known.has(p.code))
    .map((p) => ({ ...p, id: p.code, scope: '', description: null }))
  const groups = groupByCategory([...permissions, ...orphans])

  const toggle = (code: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (on) next.add(code)
      else next.delete(code)
      return next
    })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (readOnly) return onClose()
    const trimmed = name.trim()
    const slug = slugify(trimmed)
    if (trimmed.length < 2 || !slug) return setError('Use at least 2 letters or numbers.')
    setError(null)
    try {
      if (mode === 'edit' && role) {
        await updateRole({
          roleId: role.id,
          data: { name: trimmed, description: description.trim(), permissionCodes: [...selected] },
        }).unwrap()
        toast.success(`Saved ${trimmed}`)
      } else {
        await createRole({
          name: trimmed,
          slug,
          description: description.trim() || undefined,
          scope,
          permissionCodes: [...selected],
        }).unwrap()
        toast.success(`Created ${trimmed}`)
      }
      onClose()
    } catch (err) {
      toast.error(mode === 'edit' ? 'Couldn’t save the role' : 'Couldn’t create the role', {
        description: describeError(err).message,
      })
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent size="xl" className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? 'New role' : readOnly ? role?.name : `Edit ${role?.name}`}
          </DialogTitle>
          <DialogDescription>
            {readOnly
              ? 'System roles are managed by the platform and can’t be changed here.'
              : 'Pick the permissions this role grants. Changes apply to everyone who holds it.'}
          </DialogDescription>
        </DialogHeader>
        <form id="role-form" onSubmit={submit} className="flex flex-col gap-5" noValidate>
          {!readOnly && (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Name"
                error={error ?? undefined}
                hint={mode === 'create' && name.trim() ? `Slug: ${slugify(name)}` : undefined}
              >
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </FormField>
              <div className="flex flex-col gap-[7px]">
                <Label htmlFor="role-scope">Scope</Label>
                <Select value={scope} onValueChange={setScope} disabled={mode === 'edit'}>
                  <SelectTrigger id="role-scope" aria-describedby="role-scope-hint">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SCOPES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {SCOPE_LABEL[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldMessage id="role-scope-hint">
                  {mode === 'edit' ? 'Scope can’t change after creation.' : 'Platform roles can be assigned to accounts here.'}
                </FieldMessage>
              </div>
              <FormField label="Description" optional className="sm:col-span-2">
                <Input value={description} onChange={(e) => setDescription(e.target.value)} />
              </FormField>
            </div>
          )}

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 flex w-full items-baseline justify-between">
              <span className="type-label text-text-muted">Permissions</span>
              <span className="type-caption text-text-muted tabular-nums">{selected.size} selected</span>
            </legend>
            {groups.length === 0 ? (
              <p className="type-body-dense text-text-secondary">No permissions are registered.</p>
            ) : (
              <div className="flex flex-col divide-y divide-hairline rounded-lg border border-border">
                {groups.map(([category, items]) => {
                  const all = items.every((p) => selected.has(p.code))
                  const some = !all && items.some((p) => selected.has(p.code))
                  const catId = `cat-${slugify(category)}`
                  return (
                    <div key={category} className="flex flex-col gap-1 p-3">
                      <label htmlFor={catId} className="flex min-h-11 items-center gap-3">
                        <Checkbox
                          id={catId}
                          disabled={readOnly}
                          checked={all ? true : some ? 'indeterminate' : false}
                          onCheckedChange={(v) => items.forEach((p) => toggle(p.code, v === true))}
                        />
                        <span className="type-title-sm text-text-primary">{category}</span>
                      </label>
                      <div className="grid gap-x-4 pl-8 sm:grid-cols-2">
                        {items.map((p) => {
                          const id = `perm-${p.code}`
                          return (
                            <label key={p.code} htmlFor={id} className="flex min-h-11 items-start gap-3 py-1.5">
                              <Checkbox
                                id={id}
                                className="mt-0.5"
                                disabled={readOnly}
                                checked={selected.has(p.code)}
                                onCheckedChange={(v) => toggle(p.code, v === true)}
                              />
                              <span className="min-w-0">
                                <span className="block type-body-dense text-text-primary">{p.name}</span>
                                <span className="block truncate font-mono text-xs text-text-muted">{p.code}</span>
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </fieldset>
        </form>
        <DialogFooter>
          {readOnly ? (
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          ) : (
            <>
              <Button variant="secondary" onClick={onClose} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" form="role-form" loading={saving} loadingText="Saving">
                {mode === 'create' ? 'Create role' : 'Save role'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function AssignRolesDialog({ roles, onClose }: { roles: AdminRole[]; onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [user, setUser] = useState<AdminUserRecord | null>(null)
  const [slugs, setSlugs] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [findUsers, { isFetching: finding }] = useLazyGetUsersQuery()
  const [assign, { isLoading: saving }] = useAssignUserRolesMutation()

  const lookup = async (e: React.FormEvent) => {
    e.preventDefault()
    const address = email.trim().toLowerCase()
    if (!address) return
    setError(null)
    try {
      const res = await findUsers({ search: address, limit: 10 }).unwrap()
      const found = res.items.find((u) => u.email?.toLowerCase() === address) ?? null
      if (!found) {
        setUser(null)
        return setError('No account uses that email.')
      }
      setUser(found)
      setSlugs(new Set(found.roles.map((r) => r.toLowerCase())))
    } catch (err) {
      setError(describeError(err).message ?? 'Couldn’t look up the account.')
    }
  }

  // Roles the account holds that aren't platform roles would be dropped by the replace call.
  const unknownHeld = user
    ? user.roles.filter((r) => !roles.some((x) => x.slug.toLowerCase() === r.toLowerCase()))
    : []

  const save = async () => {
    if (!user || slugs.size === 0) return
    try {
      await assign({ userId: user.id, roleSlugs: [...slugs] }).unwrap()
      toast.success(`Updated roles for ${user.name || user.email}`)
      onClose()
    } catch (err) {
      toast.error('Couldn’t update roles', { description: describeError(err).message })
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign roles</DialogTitle>
          <DialogDescription>
            Find an account, then tick every platform role it should hold. Saving replaces its
            current platform roles.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={lookup} className="flex items-end gap-2" noValidate>
          <FormField label="Email" error={error ?? undefined} className="flex-1">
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
          <Button type="submit" variant="secondary" loading={finding} disabled={!email.trim()} className={error ? 'mb-[22px]' : undefined}>
            Find
          </Button>
        </form>
        {user && (
          <div className="flex flex-col gap-2">
            <p className="type-body-dense text-text-secondary">
              <span className="font-display font-semibold text-text-primary">
                {user.name || 'No name'}
              </span>{' '}
              · {user.email}
            </p>
            <div className="flex max-h-72 flex-col overflow-y-auto">
              {roles.map((r) => {
                const id = `assign-${r.slug}`
                return (
                  <label key={r.id} htmlFor={id} className="flex min-h-11 items-center gap-3">
                    <Checkbox
                      id={id}
                      checked={slugs.has(r.slug.toLowerCase())}
                      onCheckedChange={(v) =>
                        setSlugs((prev) => {
                          const next = new Set(prev)
                          if (v === true) next.add(r.slug.toLowerCase())
                          else next.delete(r.slug.toLowerCase())
                          return next
                        })
                      }
                    />
                    <span className="min-w-0 flex-1 type-body-dense text-text-primary">{r.name}</span>
                    <span className="font-mono text-xs text-text-muted">{r.slug}</span>
                  </label>
                )
              })}
            </div>
            {unknownHeld.length > 0 && (
              <FieldMessage error>
                Also holds {unknownHeld.map(roleLabel).join(', ')}, which isn’t a platform role and
                would be removed by saving.
              </FieldMessage>
            )}
            {slugs.size === 0 && <FieldMessage error>Pick at least one role.</FieldMessage>}
          </div>
        )}
        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving} loadingText="Saving" disabled={!user || slugs.size === 0}>
            Save roles
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
