'use client'

import { useState } from 'react'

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
import { Textarea } from '@/components/ui/textarea'
import { roleLabel, type AssignableUserRole } from '@/features/admin/access'

import {
  validateUserForm,
  type UserFormData,
  type UserFormErrors,
} from '../_lib/constants'

/**
 * Create / edit a user. The parent remounts it per open (key), so the initial form is
 * simply state. `serverErrors` carries field errors from a rejected save.
 */
export function UserFormDialog({
  mode,
  open,
  onOpenChange,
  initial,
  roleOptions,
  rolesEditable,
  rolesNote,
  saving,
  serverErrors,
  onSubmit,
}: {
  mode: 'create' | 'edit'
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: UserFormData
  roleOptions: readonly AssignableUserRole[]
  rolesEditable: boolean
  /** Why roles can't be edited here, when they can't. */
  rolesNote?: string
  saving: boolean
  serverErrors?: UserFormErrors
  onSubmit: (form: UserFormData) => void
}) {
  const [form, setForm] = useState<UserFormData>(initial)
  const [errors, setErrors] = useState<UserFormErrors>({})
  const shown = { ...serverErrors, ...errors }

  const set = <K extends keyof UserFormData>(key: K, value: UserFormData[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const toggleRole = (role: AssignableUserRole, on: boolean) =>
    set('roles', on ? [...form.roles, role] : form.roles.filter((r) => r !== role))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const next = validateUserForm(form, { rolesEditable })
    setErrors(next)
    if (Object.values(next).some(Boolean)) return
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (!saving ? onOpenChange(o) : undefined)}>
      <DialogContent size="lg" className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Add user' : 'Edit user'}</DialogTitle>
          <DialogDescription>
            {mode === 'create'
              ? 'Creates the account. They sign in with an email code or Google using this address.'
              : 'Changes save to the account straight away.'}
          </DialogDescription>
        </DialogHeader>
        <form id="user-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Email" error={shown.email}>
              <Input
                type="email"
                autoComplete="off"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
              />
            </FormField>
            <FormField label="Name" optional error={shown.name}>
              <Input value={form.name} onChange={(e) => set('name', e.target.value)} />
            </FormField>
            <FormField label="Username" optional error={shown.username}>
              <Input
                autoComplete="off"
                value={form.username}
                onChange={(e) => set('username', e.target.value)}
              />
            </FormField>
            <FormField label="Phone" optional error={shown.phone} hint="With country code">
              <Input
                type="tel"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
              />
            </FormField>
            <FormField label="Location" optional error={shown.location} className="sm:col-span-2">
              <Input value={form.location} onChange={(e) => set('location', e.target.value)} />
            </FormField>
            <FormField label="Bio" optional error={shown.bio} className="sm:col-span-2">
              <Textarea rows={3} value={form.bio} onChange={(e) => set('bio', e.target.value)} />
            </FormField>
          </div>

          <fieldset className="flex flex-col gap-2" aria-describedby="user-roles-message">
            <legend className="mb-[7px] font-display text-xs font-semibold tracking-[0.4px] text-text-secondary">
              Roles
            </legend>
            {rolesEditable ? (
              <div className="grid gap-x-4 sm:grid-cols-2">
                {roleOptions.map((role) => {
                  const id = `role-${role}`
                  return (
                    <label
                      key={role}
                      htmlFor={id}
                      className="flex min-h-11 cursor-pointer items-center gap-3 type-body-dense text-text-primary"
                    >
                      <Checkbox
                        id={id}
                        checked={form.roles.includes(role)}
                        onCheckedChange={(v) => toggleRole(role, v === true)}
                      />
                      {roleLabel(role)}
                    </label>
                  )
                })}
              </div>
            ) : (
              <p className="type-body-dense text-text-secondary">{rolesNote}</p>
            )}
            {(shown.roles || rolesEditable) && (
              <FieldMessage id="user-roles-message" error={!!shown.roles}>
                {shown.roles ??
                  (mode === 'edit'
                    ? 'Saving replaces all of this user’s platform roles with the ones ticked.'
                    : 'Only roles your account may grant are listed.')}
              </FieldMessage>
            )}
          </fieldset>
        </form>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="user-form" loading={saving} loadingText="Saving">
            {mode === 'create' ? 'Add user' : 'Save changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
