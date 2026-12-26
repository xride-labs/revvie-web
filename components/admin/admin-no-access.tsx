'use client'

import Link from 'next/link'
import { SignOutIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Logo } from '@/components/patterns/logo'
import { CONTACT_MAILTO } from '@/config/site'
import {
  BRAND_PORTAL_ROLES,
  CLUB_PORTAL_ROLES,
  ROLES,
  hasAnyRole,
} from '@/core/auth/roles'
import { consumerHref } from '@/features/admin/consumer-url'
import { signOutAndReset } from '@/lib/sign-out'

/**
 * Signed in, but not an Admin or Co-admin. Quiet (no 3D art in the admin), says why, and
 * points at whatever console the account can open instead.
 */
export function AdminNoAccess({
  account,
  roles,
  consumerOrigin = '',
}: {
  account: string | null
  roles: string[]
  /** Set on the admin host so the console links leave the /admin rewrite. */
  consumerOrigin?: string
}) {
  const isModerator = hasAnyRole(roles, ROLES.MODERATOR)
  const alternatives = [
    ...(hasAnyRole(roles, ...CLUB_PORTAL_ROLES)
      ? [{ label: 'Open the club console', href: consumerHref(consumerOrigin, '/home') }]
      : []),
    ...(hasAnyRole(roles, ...BRAND_PORTAL_ROLES)
      ? [
          {
            label: 'Open the brand portal',
            href: consumerHref(consumerOrigin, '/brand/dashboard'),
          },
        ]
      : []),
  ]

  const handleSignOut = () => void signOutAndReset('/admin')

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-text-primary">
      <header className="flex h-14 items-center border-b border-border px-4 sm:px-6">
        <Logo href="/" caption="Admin" />
      </header>
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="flex w-full max-w-md flex-col gap-4">
          <p className="type-eyebrow">Admin console</p>
          <h1 className="type-display-sm text-text-primary">
            This account can’t open the admin console
          </h1>
          <p className="type-body text-text-secondary">
            {isModerator
              ? 'Moderator accounts don’t have admin console access yet: the admin API only accepts Admin and Co-admin roles.'
              : 'The admin console is for the Revvie team. It needs the Admin or Co-admin role.'}{' '}
            If you should have access, ask a super admin to grant it on the Team page.
          </p>
          {account && (
            <p className="type-caption text-text-muted">Signed in as {account}</p>
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            {alternatives.map((a) => (
              <Button key={a.href} asChild variant="secondary">
                <Link href={a.href}>{a.label}</Link>
              </Button>
            ))}
            <Button variant="outline" onClick={handleSignOut}>
              <SignOutIcon size={18} aria-hidden />
              Sign out
            </Button>
          </div>
          <p className="type-caption text-text-muted">
            Questions?{' '}
            <a
              href={CONTACT_MAILTO}
              className="text-brand-primary-text underline-offset-4 hover:underline"
            >
              hello@xride-labs.in
            </a>
          </p>
        </div>
      </main>
    </div>
  )
}
