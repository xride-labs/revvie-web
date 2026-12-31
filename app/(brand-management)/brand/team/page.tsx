'use client'

import { useMemo, useState } from 'react'
import {
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  UserGearIcon,
  UserPlusIcon,
} from '@phosphor-icons/react'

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
import { Skeleton } from '@/components/ui/skeleton'
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  RowActions,
  SectionHeader,
  type RowAction,
} from '@/components/patterns'
import { BrandPage, BrandPageGate, type ActiveBusiness } from '@/components/brand/brand-page'
import { hasBrandPermission } from '@/components/brand/brand-access'
import { formatDate } from '@/components/brand/format'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import {
  useAssignBusinessMemberRoleMutation,
  useDeleteBusinessRoleMutation,
  useGetBusinessRolesQuery,
  useGetTeamMembersQuery,
  useRemoveTeamMemberMutation,
  useUpdateTeamMemberRoleMutation,
} from '@/features/business/api'
import {
  resolveMemberRole,
  type BrandMemberRecord,
  type BusinessRole,
} from '@/features/business/schemas'
import { initials } from '@/shared/lib/initials'

import { InviteMemberDialog } from './_components/invite-member-dialog'
import { RoleEditorDialog } from './_components/role-editor-dialog'
import { RoleSelect, assignableRoles } from './_components/role-select'

export default function BrandTeamPage() {
  return <BrandPageGate>{(active) => <Team {...active} />}</BrandPageGate>
}

function Team({ business, businessId, viewer }: ActiveBusiness) {
  const canMembers = hasBrandPermission(viewer, 'business:manage_members')
  const canRoles = hasBrandPermission(viewer, 'business:manage_roles')

  const members = useGetTeamMembersQuery(businessId, { skip: !canMembers })
  const roles = useGetBusinessRolesQuery(businessId)
  const [removeMember, { isLoading: removing }] = useRemoveTeamMemberMutation()
  const [deleteRole, { isLoading: deletingRole }] = useDeleteBusinessRoleMutation()

  const [inviteOpen, setInviteOpen] = useState(false)
  const [roleTarget, setRoleTarget] = useState<BrandMemberRecord | null>(null)
  const [removeTarget, setRemoveTarget] = useState<BrandMemberRecord | null>(null)
  const [editorRole, setEditorRole] = useState<BusinessRole | 'new' | null>(null)
  const [deleteRoleTarget, setDeleteRoleTarget] = useState<BusinessRole | null>(null)

  const roleList = useMemo(() => roles.data ?? [], [roles.data])
  const memberList = members.data ?? []
  const assignable = assignableRoles(roleList, canRoles)

  const handleRemove = async () => {
    if (!removeTarget) return
    try {
      await removeMember({ businessId, userId: removeTarget.userId }).unwrap()
      toastSuccess('Member removed')
      setRemoveTarget(null)
    } catch (err) {
      toastFailure('remove the member', err)
    }
  }

  const handleDeleteRole = async () => {
    if (!deleteRoleTarget) return
    try {
      await deleteRole({ businessId, roleId: deleteRoleTarget.id }).unwrap()
      toastSuccess('Role deleted')
      setDeleteRoleTarget(null)
    } catch (err) {
      toastFailure('delete the role', err)
    }
  }

  return (
    <BrandPage width="narrow">
      <PageHeader
        title="Team"
        description={`People who help run ${business.displayName} in the brand portal. The owner always has full access and is not listed.`}
        actions={
          canMembers ? (
            <Button onClick={() => setInviteOpen(true)}>
              <UserPlusIcon size={18} aria-hidden />
              Add member
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-8">
        {canMembers && (
          <section aria-labelledby="members-heading">
            <SectionHeader id="members-heading" title="Members" />
            {members.isError ? (
              <ErrorState
                variant="panel"
                what="load members"
                error={members.error}
                onRetry={members.refetch}
                retrying={members.isFetching}
              />
            ) : members.isLoading ? (
              <Card padding="none" aria-hidden>
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="flex items-center gap-3 border-b border-hairline p-4 last:border-b-0">
                    <Skeleton className="size-10 rounded-full" />
                    <div className="flex flex-1 flex-col gap-2">
                      <Skeleton className="h-4 w-1/3 rounded-[8px]" />
                      <Skeleton className="h-3 w-1/2 rounded-[6px]" />
                    </div>
                  </div>
                ))}
              </Card>
            ) : memberList.length === 0 ? (
              <EmptyState
                title="Just the owner so far"
                description="Add people who already have a Revvie account by their email address."
                action={
                  <Button size="sm" variant="secondary" onClick={() => setInviteOpen(true)}>
                    Add member
                  </Button>
                }
              />
            ) : (
              <Card padding="none">
                <ul className="divide-y divide-hairline">
                  {memberList.map((m) => {
                    const role = resolveMemberRole(m, roleList)
                    const name = m.user.name || m.user.email || 'Revvie rider'
                    const actions: RowAction[] = []
                    if (assignable.length > 0)
                      actions.push({
                        label: 'Change role',
                        icon: UserGearIcon,
                        onSelect: () => setRoleTarget(m),
                      })
                    actions.push({
                      label: 'Remove from team',
                      icon: TrashIcon,
                      destructive: true,
                      separated: true,
                      onSelect: () => setRemoveTarget(m),
                    })
                    return (
                      <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                        <Avatar className="size-10">
                          {m.user.avatar && <AvatarImage src={m.user.avatar} alt="" />}
                          <AvatarFallback>{initials(name)}</AvatarFallback>
                        </Avatar>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate type-title-sm text-text-primary">{name}</span>
                          <span className="truncate type-caption text-text-secondary">
                            {[m.user.name ? m.user.email : null, `joined ${formatDate(m.joinedAt)}`]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </div>
                        <Badge tone={role?.isSystem === false ? 'info' : 'neutral'} size="sm">
                          {role?.name ?? '—'}
                        </Badge>
                        <RowActions label={`Actions for ${name}`} actions={actions} />
                      </li>
                    )
                  })}
                </ul>
              </Card>
            )}
          </section>
        )}

        <section aria-labelledby="roles-heading">
          <SectionHeader
            id="roles-heading"
            title="Roles"
            description="What each role can do in the brand portal."
            action={
              canRoles ? (
                <Button variant="secondary" size="sm" onClick={() => setEditorRole('new')}>
                  <PlusIcon size={16} aria-hidden />
                  New role
                </Button>
              ) : undefined
            }
          />
          {roles.isError ? (
            <ErrorState
              variant="panel"
              what="load roles"
              error={roles.error}
              onRetry={roles.refetch}
              retrying={roles.isFetching}
            />
          ) : roles.isLoading ? (
            <Skeleton className="h-48 rounded-lg" />
          ) : (
            <Card padding="none">
              <ul className="divide-y divide-hairline">
                {roleList.map((r) => (
                  <li key={r.id} className="flex items-start gap-3 px-4 py-3">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="type-title-sm text-text-primary">{r.name}</span>
                        {!r.isSystem && (
                          <Badge tone="info" size="sm">
                            Custom
                          </Badge>
                        )}
                        {/* The owner is not a member row, so their count would read 0. */}
                        {r.slug !== 'owner' && (
                          <span className="type-caption text-text-muted">
                            {r.memberCount} {r.memberCount === 1 ? 'member' : 'members'}
                          </span>
                        )}
                      </div>
                      {r.description && (
                        <p className="type-caption text-text-secondary">{r.description}</p>
                      )}
                      <p className="type-caption text-text-secondary">
                        {r.permissions.length > 0
                          ? r.permissions.map((p) => p.name).join(' · ')
                          : 'Opens the dashboard only'}
                      </p>
                    </div>
                    {canRoles && !r.isSystem && (
                      <RowActions
                        label={`Actions for role ${r.name}`}
                        actions={[
                          { label: 'Edit role', icon: PencilSimpleIcon, onSelect: () => setEditorRole(r) },
                          {
                            label: 'Delete role',
                            icon: TrashIcon,
                            destructive: true,
                            separated: true,
                            onSelect: () => setDeleteRoleTarget(r),
                          },
                        ]}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </section>
      </div>

      {canMembers && (
        <InviteMemberDialog
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          businessId={businessId}
          roles={roleList}
        />
      )}

      <ChangeRoleDialog
        key={roleTarget?.id ?? 'none'}
        member={roleTarget}
        onClose={() => setRoleTarget(null)}
        businessId={businessId}
        roles={roleList}
        canRoles={canRoles}
      />

      {editorRole && (
        <RoleEditorDialog
          key={editorRole === 'new' ? 'new' : editorRole.id}
          open
          onOpenChange={(o) => !o && setEditorRole(null)}
          businessId={businessId}
          role={editorRole === 'new' ? null : editorRole}
        />
      )}

      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(o) => !o && setRemoveTarget(null)}
        destructive
        title="Remove from the team?"
        description={`${removeTarget?.user.name || removeTarget?.user.email || 'This member'} loses access to the brand portal for ${business.displayName}.`}
        confirmLabel="Remove"
        loading={removing}
        onConfirm={handleRemove}
      />

      <ConfirmDialog
        open={!!deleteRoleTarget}
        onOpenChange={(o) => !o && setDeleteRoleTarget(null)}
        destructive
        title={`Delete the ${deleteRoleTarget?.name ?? ''} role?`}
        description={
          deleteRoleTarget && deleteRoleTarget.memberCount > 0
            ? `${deleteRoleTarget.memberCount} ${deleteRoleTarget.memberCount === 1 ? 'member has' : 'members have'} this role and will be moved to the view-only member role. This can't be undone.`
            : "This can't be undone."
        }
        confirmLabel="Delete role"
        loading={deletingRole}
        onConfirm={handleDeleteRole}
      />
    </BrandPage>
  )
}

function ChangeRoleDialog({
  member,
  onClose,
  businessId,
  roles,
  canRoles,
}: {
  member: BrandMemberRecord | null
  onClose: () => void
  businessId: string
  roles: BusinessRole[]
  canRoles: boolean
}) {
  const [assignRole, { isLoading: assigning }] = useAssignBusinessMemberRoleMutation()
  const [updateLegacyRole, { isLoading: updatingLegacy }] = useUpdateTeamMemberRoleMutation()
  const saving = assigning || updatingLegacy
  const current = member ? resolveMemberRole(member, roles) : null
  const [roleId, setRoleId] = useState<string>(current?.id ?? '')
  const options = assignableRoles(roles, canRoles)

  const save = async () => {
    if (!member) return
    const target = roles.find((r) => r.id === roleId)
    if (!target) return
    try {
      if (canRoles) {
        await assignRole({ businessId, userId: member.userId, roleId: target.id }).unwrap()
      } else {
        // business:manage_members without manage_roles: the legacy route takes system slugs.
        const slug = target.slug.toUpperCase() as 'ADMIN' | 'MODERATOR' | 'MEMBER'
        await updateLegacyRole({ businessId, userId: member.userId, data: { role: slug } }).unwrap()
      }
      toastSuccess('Role changed')
      onClose()
    } catch (err) {
      toastFailure('change the role', err)
    }
  }

  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent size="form">
        <DialogHeader>
          <DialogTitle>Change role</DialogTitle>
          <DialogDescription>
            {member?.user.name || member?.user.email}
            {current ? `, currently ${current.name}` : ''}
          </DialogDescription>
        </DialogHeader>
        <RoleSelect id="change-role" roles={options} value={roleId} onChange={setRoleId} />
        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving} disabled={!roleId || roleId === current?.id}>
            Save role
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
