'use client'

import Link from 'next/link'
import { SignOutIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { CONTACT_MAILTO } from '@/config/site'
import { cn } from '@/lib/utils'
import { ApkDownloadClient } from './apk-download-client'
import { Logo } from './logo'
import { SceneArt } from './scene-art'

/**
 * Shown by the console shells when a signed-in user has no club-manage, brand or admin access
 * (owner decision 4): the web app is a console for managers; riders use the mobile app.
 * Not a dead end: it offers the APK, any console the user CAN open, and sign out.
 */
export interface NoConsoleAccessProps {
  /** Shown as "Signed in as …". */
  account?: string | null
  /** Consoles this user can open instead (brand portal, admin). */
  alternatives?: { label: string; href: string }[]
  /**
   * The user's other clubs. The active club decides access, so a manager whose active club is
   * one they only ride with can switch here instead of being stuck.
   */
  otherClubs?: { id: string; name: string }[]
  onSelectClub?: (id: string) => void
  onSignOut?: () => void
  className?: string
}

export function NoConsoleAccess({
  account,
  alternatives = [],
  otherClubs = [],
  onSelectClub,
  onSignOut,
  className,
}: NoConsoleAccessProps) {
  return (
    <div className={cn('flex min-h-dvh flex-col bg-canvas', className)}>
      <header className="flex h-16 items-center border-b border-border px-4 sm:px-6">
        <Logo href="/" />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="flex w-full max-w-xl flex-col items-center text-center">
          <SceneArt name="motorcycle" size={168} motion="pop" priority />
          <p className="mt-6 type-eyebrow">Closed beta</p>
          <h1 className="mt-2 type-display-lg text-text-primary">
            Revvie for riders lives in the app
          </h1>
          <p className="mt-3 max-w-[52ch] type-body text-text-secondary">
            This website is the console for club managers, brand owners and the Revvie
            team. Rides, live tracking, your garage and messages are in the Android app.
          </p>

          {/* No invite link: whoever reads this has already signed in. */}
          <ApkDownloadClient variant="full" align="center" hideInvite className="mt-7" />

          {onSelectClub && otherClubs.length > 0 && (
            <div className="mt-8 flex w-full flex-col items-center gap-3 border-t border-border pt-6">
              <p className="type-body-dense text-text-secondary">
                You also run these clubs. Switch to one to open its console.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {otherClubs.map((c) => (
                  <Button
                    key={c.id}
                    variant="secondary"
                    size="sm"
                    onClick={() => onSelectClub(c.id)}
                  >
                    {c.name}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {alternatives.length > 0 && (
            <div className="mt-8 flex w-full flex-col items-center gap-3 border-t border-border pt-6">
              <p className="type-body-dense text-text-secondary">
                Your account can also open
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {alternatives.map((a) => (
                  <Button key={a.href} asChild variant="secondary" size="sm">
                    <Link href={a.href}>{a.label}</Link>
                  </Button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-8 max-w-[52ch] type-caption text-text-muted">
            Manage a club or a brand? Sign in with the account that holds that role, or
            write to{' '}
            <a
              href={CONTACT_MAILTO}
              className="text-brand-primary-text underline-offset-4 hover:underline"
            >
              hello@xride-labs.in
            </a>
            .
          </p>

          {(account || onSignOut) && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 type-caption text-text-muted">
              {account && <span>Signed in as {account}</span>}
              {onSignOut && (
                <Button variant="ghost" size="xs" onClick={onSignOut}>
                  <SignOutIcon aria-hidden className="size-4" />
                  Sign out
                </Button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
