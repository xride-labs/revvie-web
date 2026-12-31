'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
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
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import { useInviteTeamMemberMutation } from '@/features/business/api'
import type { BusinessRole } from '@/features/business/schemas'

import { RoleSelect, invitableRoles } from './role-select'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Adds an existing Revvie account to the team (`POST /business/:id/members`). There is no
 * email invitation flow: the backend adds the account straight away, or 404s if no account
 * uses that email.
 */
export function InviteMemberDialog({
  open,
  onOpenChange,
  businessId,
  roles,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  businessId: string
  roles: BusinessRole[]
}) {
  const [invite, { isLoading }] = useInviteTeamMemberMutation()
  const options = invitableRoles(roles)
  // Member grants no page yet, so the preselected role is one that can do something.
  const defaultRole =
    options.find((r) => r.slug === 'moderator')?.id ?? options[0]?.id ?? ''
  const [email, setEmail] = useState('')
  const [roleId, setRoleId] = useState('')
  const [error, setError] = useState<string | undefined>()
  const effectiveRoleId = roleId || defaultRole

  const close = () => {
    onOpenChange(false)
    setEmail('')
    setRoleId('')
    setError(undefined)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    // Accounts are stored in lower case and the server matches exactly.
    const value = email.trim().toLowerCase()
    if (!EMAIL.test(value)) {
      setError('Enter the email address of their Revvie account.')
      document.getElementById('invite-email')?.focus()
      return
    }
    const role = options.find((r) => r.id === effectiveRoleId)
    const slug = (role?.slug ?? 'member').toUpperCase() as 'ADMIN' | 'MODERATOR' | 'MEMBER'
    try {
      await invite({ businessId, data: { email: value, role: slug } }).unwrap()
      toastSuccess('Member added', `${value} now has access as ${role?.name ?? 'member'}.`)
      close()
    } catch (err) {
      const status = (err as { status?: number })?.status
      if (status === 404) {
        setError('No Revvie account uses this email. Ask them to sign up in the app first.')
        return
      }
      toastFailure('add the member', err)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(true) : !isLoading && close())}>
      <DialogContent size="form">
        <DialogHeader>
          <DialogTitle>Add a team member</DialogTitle>
          <DialogDescription>
            They need a Revvie account. They get access straight away; no email is sent.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FormField label="Email" error={error}>
            <Input
              id="invite-email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError(undefined)
              }}
              placeholder="teammate@example.com"
            />
          </FormField>
          {options.length > 0 && (
            <RoleSelect
              id="invite-role"
              roles={options}
              value={effectiveRoleId}
              onChange={setRoleId}
            />
          )}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={close} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" loading={isLoading}>
              Add member
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
