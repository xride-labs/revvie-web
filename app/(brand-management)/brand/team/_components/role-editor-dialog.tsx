'use client'

import { useMemo, useState } from 'react'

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
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/patterns'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import {
  useCreateBusinessRoleMutation,
  useGetBusinessRolePermissionsQuery,
  useUpdateBusinessRoleMutation,
} from '@/features/business/api'
import type { BusinessPermission, BusinessRole } from '@/features/business/schemas'

/**
 * Create or edit a custom business role (`POST/PATCH /business/:id/roles`). Permissions come
 * from `GET /business/:id/roles/permissions`; system roles are read-only (the server refuses).
 */
export function RoleEditorDialog({
  open,
  onOpenChange,
  businessId,
  role,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  businessId: string
  role: BusinessRole | null
}) {
  const permissions = useGetBusinessRolePermissionsQuery(businessId)
  const [createRole, { isLoading: creating }] = useCreateBusinessRoleMutation()
  const [updateRole, { isLoading: updating }] = useUpdateBusinessRoleMutation()
  const saving = creating || updating

  const [name, setName] = useState(role?.name ?? '')
  const [description, setDescription] = useState(role?.description ?? '')
  const [codes, setCodes] = useState<Set<string>>(
    () => new Set(role?.permissions.map((p) => p.code) ?? []),
  )
  const [errors, setErrors] = useState<{ name?: string; codes?: string }>({})

  const groups = useMemo(() => {
    const m = new Map<string, BusinessPermission[]>()
    for (const p of permissions.data ?? []) {
      const list = m.get(p.category) ?? []
      list.push(p)
      m.set(p.category, list)
    }
    return [...m.entries()]
  }, [permissions.data])

  const toggle = (code: string, on: boolean) => {
    setCodes((prev) => {
      const next = new Set(prev)
      if (on) next.add(code)
      else next.delete(code)
      return next
    })
    setErrors((e) => ({ ...e, codes: undefined }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const found: typeof errors = {}
    const n = name.trim()
    if (n.length < 2) found.name = 'Enter a name of at least 2 characters.'
    else if (n.length > 60) found.name = 'Keep the name under 60 characters.'
    if (codes.size === 0) found.codes = 'Pick at least one permission.'
    setErrors(found)
    if (found.name) {
      document.getElementById('role-name')?.focus()
      return
    }
    if (found.codes) return
    const data = {
      name: n,
      // Sent even when empty: an edit keeps whatever it leaves out, so a cleared description came back.
      description: description.trim(),
      permissionCodes: [...codes],
    }
    try {
      if (role) await updateRole({ businessId, roleId: role.id, data }).unwrap()
      else await createRole({ businessId, data }).unwrap()
      toastSuccess(role ? 'Role updated' : 'Role created')
      onOpenChange(false)
    } catch (err) {
      toastFailure(role ? 'update the role' : 'create the role', err)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <DialogContent size="form" className="max-h-[calc(100dvh-48px)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{role ? 'Edit role' : 'New role'}</DialogTitle>
          <DialogDescription>
            Changes apply to everyone with this role the next time their access is checked.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FormField label="Name" error={errors.name}>
            <Input
              id="role-name"
              value={name}
              maxLength={60}
              onChange={(e) => {
                setName(e.target.value)
                setErrors((x) => ({ ...x, name: undefined }))
              }}
              placeholder="Catalogue editor"
            />
          </FormField>
          <FormField label="Description" optional>
            <Input
              id="role-description"
              value={description}
              maxLength={200}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 font-display text-xs font-semibold tracking-[0.4px] text-text-secondary">
              Permissions
            </legend>
            {permissions.isLoading ? (
              <Skeleton className="h-40 rounded-sm" />
            ) : permissions.isError ? (
              <ErrorState
                variant="inline"
                what="load permissions"
                error={permissions.error}
                onRetry={permissions.refetch}
                retrying={permissions.isFetching}
              />
            ) : (
              groups.map(([category, perms]) => (
                <div key={category} className="flex flex-col">
                  {groups.length > 1 && (
                    <p className="py-1 type-label text-text-muted">{category}</p>
                  )}
                  <div className="divide-y divide-hairline rounded-sm border border-border">
                    {perms.map((p) => {
                      const id = `perm-${p.code.replace(/[^a-z0-9]/gi, '-')}`
                      return (
                        <label
                          key={p.code}
                          htmlFor={id}
                          className="flex min-h-12 cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-elevated"
                        >
                          <Checkbox
                            id={id}
                            className="mt-0.5"
                            checked={codes.has(p.code)}
                            onCheckedChange={(v) => toggle(p.code, v === true)}
                          />
                          <span className="flex flex-col">
                            <span className="type-body-dense text-text-primary">{p.name}</span>
                            {p.description && (
                              <span className="type-caption text-text-secondary">
                                {p.description}
                              </span>
                            )}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                </div>
              ))
            )}
            {errors.codes && <FieldMessage error>{errors.codes}</FieldMessage>}
          </fieldset>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {role ? 'Save role' : 'Create role'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
