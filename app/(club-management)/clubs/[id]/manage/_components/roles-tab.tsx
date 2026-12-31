'use client'

import { useState } from 'react'
import { PlusIcon } from '@phosphor-icons/react'

import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  RowActions,
  TableMessageRow,
  TableSkeletonRows,
  Toolbar,
} from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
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
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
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
  useGetClubPermissionListQuery,
  useGetClubRoleListQuery,
} from '@/features/club-console/api'
import { formatNumber, groupPermissions } from '@/features/club-console/lib'
import type { ClubPermissionRecord, ClubRoleRecord } from '@/features/club-console/schemas'
import {
  useCreateClubRoleMutation,
  useDeleteClubRoleMutation,
  useUpdateClubRoleMutation,
} from '@/features/clubs/api'

import { runWithToast } from '../../../_components/club-ui'

/**
 * Club roles (`GET /clubs/:id/roles`: the platform's system club roles plus this club's
 * custom roles). Custom roles are created, edited and deleted here with real permission
 * codes from `GET /clubs/:id/roles/permissions`; system roles are read-only.
 */
export function RolesTab({ clubId, canEdit }: { clubId: string; canEdit: boolean }) {
  const roles = useGetClubRoleListQuery(clubId)
  const permissions = useGetClubPermissionListQuery(clubId, { skip: !canEdit })
  const [deleteRole, deleteState] = useDeleteClubRoleMutation()
  const [editing, setEditing] = useState<ClubRoleRecord | 'new' | null>(null)
  const [deleting, setDeleting] = useState<ClubRoleRecord | null>(null)

  const permissionName = new Map((permissions.data ?? []).map((p) => [p.code, p.name]))
  const list = roles.data ?? []

  return (
    <section aria-label="Roles">
      <Toolbar
        actions={
          canEdit ? (
            <Button size="sm" onClick={() => setEditing('new')} disabled={!permissions.data}>
              <PlusIcon aria-hidden className="size-[18px]" />
              New role
            </Button>
          ) : null
        }
      >
        <p className="type-body-dense text-text-secondary">
          Roles decide what members can do. Assign them from the Members tab.
        </p>
      </Toolbar>

      {roles.isError ? (
        <ErrorState
          what="load roles"
          error={roles.error}
          onRetry={roles.refetch}
          retrying={roles.isFetching}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <Table aria-label="Club roles" aria-busy={roles.isFetching}>
            <TableHeader>
              <TableRow>
                <TableHead>Role</TableHead>
                <TableHead className="hidden md:table-cell">Can</TableHead>
                <TableHead numeric>Members</TableHead>
                <TableHead className="w-0">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.isLoading ? (
                <TableSkeletonRows rows={5} columns={4} />
              ) : list.length === 0 ? (
                <TableMessageRow colSpan={4}>
                  <EmptyState bare title="No roles found" />
                </TableMessageRow>
              ) : (
                list.map((role) => {
                  const names = role.permissions.map((c) => permissionName.get(c) ?? c)
                  return (
                    <TableRow key={role.id}>
                      <TableCell className="align-top whitespace-normal">
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="flex flex-wrap items-center gap-2 type-title-sm text-text-primary">
                            {role.name}
                            {role.isSystem && (
                              <Badge tone="neutral" size="sm">
                                System
                              </Badge>
                            )}
                          </span>
                          {role.description && (
                            <span className="type-caption text-text-secondary">
                              {role.description}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="hidden max-w-[48ch] align-top text-text-secondary md:table-cell">
                        {names.length === 0
                          ? 'View the club'
                          : names.length > 4
                            ? `${names.slice(0, 4).join(', ')} and ${names.length - 4} more`
                            : names.join(', ')}
                      </TableCell>
                      <TableCell numeric className="align-top">
                        {formatNumber(role.memberCount)}
                      </TableCell>
                      <TableCell className="text-right align-top">
                        {canEdit && !role.isSystem && (
                          <RowActions
                            label={`Actions for ${role.name}`}
                            actions={[
                              { label: 'Edit role', onSelect: () => setEditing(role) },
                              {
                                label: 'Delete role',
                                destructive: true,
                                separated: true,
                                onSelect: () => setDeleting(role),
                              },
                            ]}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent size="lg">
          {editing && (
            <RoleForm
              key={editing === 'new' ? 'new' : editing.id}
              clubId={clubId}
              role={editing === 'new' ? null : editing}
              permissions={permissions.data ?? []}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete the ${deleting?.name ?? ''} role?`}
        description="Members who hold it go back to the default member role."
        confirmLabel="Delete role"
        destructive
        loading={deleteState.isLoading}
        onConfirm={async () => {
          if (!deleting) return
          const ok = await runWithToast(
            () => deleteRole({ clubId, roleId: deleting.id }).unwrap(),
            { success: 'Role deleted', error: "Couldn't delete the role" },
          )
          if (ok) setDeleting(null)
        }}
      />
    </section>
  )
}

function RoleForm({
  clubId,
  role,
  permissions,
  onDone,
}: {
  clubId: string
  role: ClubRoleRecord | null
  permissions: ClubPermissionRecord[]
  onDone: () => void
}) {
  const [name, setName] = useState(role?.name ?? '')
  const [description, setDescription] = useState(role?.description ?? '')
  const [codes, setCodes] = useState<Set<string>>(new Set(role?.permissions ?? []))
  const [nameError, setNameError] = useState<string | undefined>()
  const [createRole, createState] = useCreateClubRoleMutation()
  const [updateRole, updateState] = useUpdateClubRoleMutation()
  const groups = groupPermissions(permissions)

  const toggle = (code: string) =>
    setCodes((prev) => {
      const next = new Set(prev)
      if (next.has(code)) next.delete(code)
      else next.add(code)
      return next
    })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) {
      setNameError('Use at least 2 characters.')
      return
    }
    const data = {
      name: name.trim(),
      // An edit sends an empty description as it is: leaving it out keeps the old one.
      description: role ? description.trim() : description.trim() || undefined,
      permissionCodes: [...codes],
    }
    const ok = await runWithToast(
      () =>
        role
          ? updateRole({ clubId, roleId: role.id, data }).unwrap()
          : createRole({ clubId, data }).unwrap(),
      role
        ? { success: 'Role updated', error: "Couldn't update the role" }
        : { success: 'Role created', error: "Couldn't create the role" },
    )
    if (ok) onDone()
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{role ? `Edit ${role.name}` : 'New role'}</DialogTitle>
        <DialogDescription>Pick exactly what members with this role can do.</DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Name" error={nameError}>
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setNameError(undefined)
            }}
            maxLength={60}
          />
        </FormField>
        <FormField label="Description" optional>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={200}
            rows={1}
            className="min-h-12"
          />
        </FormField>
      </div>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 type-label text-text-muted">
          Permissions · {codes.size} selected
        </legend>
        {groups.map((group) => (
          <div key={group.category} className="flex flex-col">
            <p className="type-title-sm text-text-primary">{group.category}</p>
            <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
              {group.permissions.map((p) => {
                const id = `perm-${p.code}`
                return (
                  <li key={p.code} className="flex items-start gap-3 py-2">
                    <Checkbox
                      id={id}
                      checked={codes.has(p.code)}
                      onCheckedChange={() => toggle(p.code)}
                      className="mt-0.5"
                    />
                    <label htmlFor={id} className="flex flex-col">
                      <span className="type-body-dense text-text-primary">{p.name}</span>
                      {p.description && (
                        <span className="type-caption text-text-secondary">{p.description}</span>
                      )}
                    </label>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </fieldset>

      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={createState.isLoading || updateState.isLoading}>
          {role ? 'Save role' : 'Create role'}
        </Button>
      </DialogFooter>
    </form>
  )
}
