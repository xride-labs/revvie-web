import type { AdminUserRecord } from '@/entities/admin/model'
import {
  ASSIGNABLE_USER_ROLES,
  roleLabel,
  type AssignableUserRole,
} from '@/features/admin/access'
import type { CsvColumn } from '@/features/admin/csv-export'

export const USERS_PAGE_SIZE = 25

/** Backend `GET /admin/users?role=` accepts exactly these. */
export const ROLE_FILTER_OPTIONS = ASSIGNABLE_USER_ROLES

export type StatusFilter = 'all' | 'active' | 'pending'

export const STATUS_LABEL: Record<'active' | 'pending', string> = {
  active: 'Active',
  pending: 'Pending',
}

export type UserFormData = {
  email: string
  name: string
  username: string
  phone: string
  bio: string
  location: string
  roles: AssignableUserRole[]
}

export const EMPTY_FORM: UserFormData = {
  email: '',
  name: '',
  username: '',
  phone: '',
  bio: '',
  location: '',
  roles: ['RIDER'],
}

export type UserFormErrors = Partial<Record<keyof UserFormData, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Client-side copy of the backend `createAdminUserSchema` / `updateAdminUserSchema` limits. */
export function validateUserForm(form: UserFormData, { rolesEditable = true } = {}): UserFormErrors {
  const errors: UserFormErrors = {}
  const email = form.email.trim()
  if (!email) errors.email = 'Email is required.'
  else if (!EMAIL.test(email)) errors.email = 'Enter a valid email address.'
  const name = form.name.trim()
  if (name && (name.length < 2 || name.length > 100)) errors.name = 'Use 2 to 100 characters.'
  const username = form.username.trim()
  if (username && (username.length < 2 || username.length > 50))
    errors.username = 'Use 2 to 50 characters.'
  const phone = form.phone.trim()
  if (phone && (phone.length < 10 || phone.length > 20))
    errors.phone = 'Use 10 to 20 characters, including the country code.'
  if (form.location.trim().length > 200) errors.location = 'Keep it under 200 characters.'
  if (form.bio.trim().length > 500) errors.bio = 'Keep it under 500 characters.'
  if (rolesEditable && form.roles.length === 0) errors.roles = 'Pick at least one role.'
  return errors
}

export function formFromUser(user: AdminUserRecord): UserFormData {
  return {
    email: user.email ?? '',
    name: user.name ?? '',
    username: user.username ?? '',
    phone: user.phone ?? '',
    bio: user.bio ?? '',
    location: user.location ?? '',
    roles: user.roles
      .map((r) => r.toUpperCase())
      .filter((r): r is AssignableUserRole =>
        (ASSIGNABLE_USER_ROLES as readonly string[]).includes(r),
      ),
  }
}

export function sameRoles(a: readonly string[], b: readonly string[]): boolean {
  const x = new Set(a.map((r) => r.toUpperCase()))
  const y = new Set(b.map((r) => r.toUpperCase()))
  return x.size === y.size && [...x].every((r) => y.has(r))
}

export const rolesText = (roles: readonly string[]) =>
  roles.length ? roles.map(roleLabel).join(', ') : '—'

export const USER_CSV_COLUMNS: CsvColumn<AdminUserRecord>[] = [
  { header: 'ID', value: (u) => u.id },
  { header: 'Name', value: (u) => u.name },
  { header: 'Username', value: (u) => u.username },
  { header: 'Email', value: (u) => u.email },
  { header: 'Phone', value: (u) => u.phone },
  { header: 'Roles', value: (u) => u.roles.join(' ') },
  { header: 'Status', value: (u) => u.status },
  { header: 'Email verified', value: (u) => u.emailVerified },
  { header: 'Phone verified', value: (u) => u.phoneVerified },
  { header: 'Rides completed', value: (u) => u.ridesCompleted },
  { header: 'Rides created', value: (u) => u._count.createdRides },
  { header: 'Clubs created', value: (u) => u._count.createdClubs },
  { header: 'Location', value: (u) => u.location },
  { header: 'Joined', value: (u) => u.createdAt },
]
