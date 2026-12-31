'use client'

import {
  CheckCircleIcon,
  ClockCounterClockwiseIcon,
  EyeIcon,
  PencilSimpleIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  EmptyState,
  ErrorState,
  RowActions,
  TableMessageRow,
  TablePagination,
  TableSkeletonRows,
  type RowAction,
} from '@/components/patterns'
import type { AdminUserRecord } from '@/entities/admin/model'
import { initials } from '@/shared/lib/initials'

import { STATUS_LABEL, rolesText } from '../_lib/constants'

const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const COLUMNS = 6
// The header's show/hide classes, so loading placeholders hide with their column.
const COLUMN_CLASSES = [
  undefined,
  'hidden md:table-cell',
  undefined,
  'hidden sm:table-cell',
  'hidden lg:table-cell',
]

export interface UserRowPermissions {
  canManage: boolean
  canDelete: boolean
}

export function UserTable({
  users,
  loading,
  fetching,
  error,
  onRetry,
  filtered,
  onClearFilters,
  page,
  pageSize,
  total,
  onPageChange,
  permissionsFor,
  onView,
  onEdit,
  onSetStatus,
  onDelete,
}: {
  users: AdminUserRecord[]
  loading: boolean
  fetching: boolean
  error: unknown
  onRetry: () => void
  filtered: boolean
  onClearFilters: () => void
  page: number
  pageSize: number
  total: number | undefined
  onPageChange: (page: number) => void
  permissionsFor: (user: AdminUserRecord) => UserRowPermissions
  onView: (user: AdminUserRecord) => void
  onEdit: (user: AdminUserRecord) => void
  onSetStatus: (user: AdminUserRecord, status: 'active' | 'pending') => void
  onDelete: (user: AdminUserRecord) => void
}) {
  return (
    <Card padding="none" className="gap-0 overflow-hidden">
      <div className="overflow-x-auto">
        <Table aria-busy={fetching || undefined}>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead className="hidden md:table-cell">Roles</TableHead>
              <TableHead>Status</TableHead>
              <TableHead numeric className="hidden sm:table-cell">
                Rides
              </TableHead>
              <TableHead className="hidden lg:table-cell">Joined</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeletonRows rows={8} columns={COLUMNS} columnClassNames={COLUMN_CLASSES} />
            ) : error ? (
              <TableMessageRow colSpan={COLUMNS}>
                <ErrorState
                  variant="inline"
                  what="load users"
                  error={error}
                  onRetry={onRetry}
                  retrying={fetching}
                />
              </TableMessageRow>
            ) : users.length === 0 ? (
              <TableMessageRow colSpan={COLUMNS}>
                <EmptyState
                  bare
                  title={filtered ? 'No users match these filters' : 'No users yet'}
                  description={
                    filtered ? 'Try a different search, role or status.' : undefined
                  }
                  action={
                    filtered ? (
                      <button
                        type="button"
                        onClick={onClearFilters}
                        className="min-h-11 font-display text-sm font-semibold text-brand-primary-text underline-offset-4 hover:underline"
                      >
                        Clear filters
                      </button>
                    ) : undefined
                  }
                />
              </TableMessageRow>
            ) : (
              users.map((user) => {
                const { canManage, canDelete } = permissionsFor(user)
                const status = user.status ?? (user.emailVerified ? 'active' : 'pending')
                const name = user.name || user.username || user.email || 'this user'
                const actions: RowAction[] = [
                  { label: 'View details', icon: EyeIcon, onSelect: () => onView(user) },
                  ...(canManage
                    ? [
                        { label: 'Edit', icon: PencilSimpleIcon, onSelect: () => onEdit(user) },
                        status === 'active'
                          ? {
                              label: 'Set to pending',
                              icon: ClockCounterClockwiseIcon,
                              onSelect: () => onSetStatus(user, 'pending'),
                            }
                          : {
                              label: 'Set to active',
                              icon: CheckCircleIcon,
                              onSelect: () => onSetStatus(user, 'active'),
                            },
                      ]
                    : []),
                  ...(canDelete
                    ? [
                        {
                          label: 'Delete user',
                          icon: TrashIcon,
                          destructive: true,
                          separated: true,
                          onSelect: () => onDelete(user),
                        },
                      ]
                    : []),
                ]
                return (
                  <TableRow key={user.id}>
                    <TableCell primary>
                      <button
                        type="button"
                        onClick={() => onView(user)}
                        className="-mx-1 flex min-h-11 max-w-full items-center gap-3 rounded-sm px-1 text-left focus-visible:outline-2 focus-visible:outline-brand-primary"
                      >
                        <Avatar className="size-8">
                          {user.image && <AvatarImage src={user.image} alt="" />}
                          <AvatarFallback className="text-xs">
                            {initials(user.name || user.email)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="min-w-0">
                          <span className="block max-w-[14rem] truncate type-title-sm text-text-primary">
                            {user.name || 'No name'}
                          </span>
                          <span className="block max-w-[14rem] truncate type-caption text-text-muted">
                            {user.email ?? (user.username ? `@${user.username}` : '—')}
                          </span>
                        </span>
                      </button>
                    </TableCell>
                    <TableCell className="hidden max-w-[16rem] truncate text-text-secondary md:table-cell">
                      {rolesText(user.roles)}
                    </TableCell>
                    <TableCell>
                      <Badge tone={status === 'active' ? 'neutral' : 'warning'} size="sm">
                        {STATUS_LABEL[status]}
                      </Badge>
                    </TableCell>
                    <TableCell numeric className="hidden sm:table-cell">
                      {user.ridesCompleted ?? '—'}
                    </TableCell>
                    <TableCell className="hidden text-text-secondary tabular-nums lg:table-cell">
                      {dateFmt.format(new Date(user.createdAt))}
                    </TableCell>
                    <TableCell className="text-right">
                      <RowActions actions={actions} label={`Actions for ${name}`} />
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
      {!error && (total ?? 0) > 0 && (
        <TablePagination
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={onPageChange}
          itemLabel="users"
          loading={fetching}
        />
      )}
    </Card>
  )
}
