'use client'

import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { INVITABLE_MEMBER_ROLES, type BusinessRole } from '@/features/business/schemas'

const LEGACY_SLUGS = INVITABLE_MEMBER_ROLES.map((r) => r.toLowerCase())

/**
 * Roles a viewer may hand out. Owner is never assignable. With `business:manage_roles` any
 * system or custom role can be assigned by id; with only `business:manage_members` the legacy
 * route accepts the three system slugs.
 */
export function assignableRoles(roles: readonly BusinessRole[], canManageRoles: boolean) {
  return roles.filter(
    (r) =>
      r.slug !== 'owner' &&
      (canManageRoles ? true : r.isSystem && LEGACY_SLUGS.includes(r.slug)),
  )
}

/** System roles the invite route accepts, in the order the API lists them. */
export function invitableRoles(roles: readonly BusinessRole[]) {
  return roles.filter((r) => r.isSystem && LEGACY_SLUGS.includes(r.slug))
}

export function RoleSelect({
  id,
  roles,
  value,
  onChange,
  label = 'Role',
}: {
  id: string
  roles: readonly BusinessRole[]
  value: string
  onChange: (value: string) => void
  label?: string
}) {
  const selected = roles.find((r) => r.id === value || r.slug === value)
  return (
    <div className="flex flex-col gap-[7px]">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full" aria-describedby={`${id}-hint`}>
          <SelectValue placeholder="Choose a role" />
        </SelectTrigger>
        <SelectContent>
          {roles.map((r) => (
            <SelectItem key={r.id} value={r.id}>
              {r.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p id={`${id}-hint`} className="type-caption text-text-muted">
        {selected
          ? selected.permissions.length > 0
            ? `Can: ${selected.permissions.map((p) => p.name.toLowerCase()).join(', ')}.`
            : 'Can open the dashboard only.'
          : 'Each role lists what it can do.'}
      </p>
    </div>
  )
}
