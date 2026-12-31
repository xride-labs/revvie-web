'use client'

import { useState, type ComponentType } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  CaretUpDownIcon,
  ListIcon,
  LockKeyIcon,
  SignOutIcon,
  StorefrontIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Logo, LogoMark } from '@/components/patterns/logo'
import { SidebarNav } from '@/components/patterns/sidebar-nav'
import {
  ADMIN_NAV,
  ADMIN_NAV_GROUPS,
  ADMIN_SUPER_ONLY_ROUTES,
} from '@/config/nav/admin-nav'
import { isNavItemActive } from '@/config/nav/types'
import { BRAND_PORTAL_ROLES, CLUB_PORTAL_ROLES, hasAnyRole } from '@/core/auth/roles'
import { roleLabel } from '@/features/admin/access'
import { consumerHref } from '@/features/admin/consumer-url'
import { signOutAndReset } from '@/lib/sign-out'
import { initials } from '@/shared/lib/initials'

import { AdminSearch } from './admin-search'
import { AiConsoleLink, useAiConsoleAccess } from './ai-console-link'
import { AdminViewerProvider, type AdminViewer } from './admin-viewer'

function isSuperOnlyPath(pathname: string): boolean {
  return ADMIN_SUPER_ONLY_ROUTES.some(
    (r) => pathname === r || pathname.startsWith(`${r}/`),
  )
}

export function adminRouteTitle(pathname: string): string {
  return ADMIN_NAV.find((item) => isNavItemActive(item, pathname))?.label ?? 'Admin'
}

/**
 * Admin console shell (01 §4.11): canvas sidebar from config/nav/admin-nav.ts (incl. Roles),
 * a compact header with the route title and a real search, account menu in the sidebar
 * footer. Always the default scheme; no 3D art, no bell, no hard-coded counts.
 *
 * Access is decided on the server (app/admin/layout.tsx) and passed in as `viewer`.
 * Super-admin-only routes render a quiet notice for co-admins instead of the page (the
 * backend rejects their API calls anyway).
 */
export function AdminLayout({
  viewer,
  consumerOrigin = '',
  children,
}: {
  viewer: AdminViewer
  /** Set on the admin host so links to consumer consoles leave the /admin rewrite. */
  consumerOrigin?: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [navOpen, setNavOpen] = useState(false)

  const isSuperAdmin = hasAnyRole(viewer.roles, 'SUPER_ADMIN', 'ADMIN')
  const primaryRole = isSuperAdmin ? 'Admin' : roleLabel('CO_ADMIN')
  const blocked = !isSuperAdmin && isSuperOnlyPath(pathname)
  const title = adminRouteTitle(pathname)

  const otherConsoles = [
    ...(hasAnyRole(viewer.roles, ...CLUB_PORTAL_ROLES)
      ? [
          {
            label: 'Club console',
            href: consumerHref(consumerOrigin, '/home'),
            icon: UsersThreeIcon,
          },
        ]
      : []),
    ...(hasAnyRole(viewer.roles, ...BRAND_PORTAL_ROLES)
      ? [
          {
            label: 'Brand portal',
            href: consumerHref(consumerOrigin, '/brand/dashboard'),
            icon: StorefrontIcon,
          },
        ]
      : []),
  ]

  const handleSignOut = () => void signOutAndReset('/admin')

  const sidebarBody = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center border-b border-border px-4">
        <Logo href="/admin" caption="Admin" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
        <SidebarNav
          groups={ADMIN_NAV_GROUPS}
          pathname={pathname}
          canSee={(item) => item.requires !== 'superAdmin' || isSuperAdmin}
          onNavigate={onNavigate}
          aria-label="Admin console"
        />
        <OtherConsoles
          items={otherConsoles}
          askAi={isSuperAdmin}
          onNavigate={onNavigate}
        />
      </div>
      <div className="shrink-0 border-t border-border p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex min-h-12 w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              <Avatar className="size-9">
                {viewer.image && <AvatarImage src={viewer.image} alt="" />}
                <AvatarFallback>{initials(viewer.name || viewer.email)}</AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-sm font-semibold text-text-primary">
                  {viewer.name || viewer.email || 'Your account'}
                </span>
                <span className="block truncate type-caption text-text-muted">
                  {primaryRole}
                </span>
              </span>
              <CaretUpDownIcon
                size={16}
                className="shrink-0 text-text-muted"
                aria-hidden
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-60">
            {viewer.email && (
              <DropdownMenuLabel className="truncate font-sans font-normal tracking-normal normal-case text-text-secondary">
                {viewer.email}
              </DropdownMenuLabel>
            )}
            {viewer.email && <DropdownMenuSeparator />}
            <DropdownMenuItem onSelect={handleSignOut}>
              <SignOutIcon size={18} aria-hidden />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )

  return (
    <AdminViewerProvider viewer={viewer} consumerOrigin={consumerOrigin}>
      <div className="min-h-dvh bg-canvas text-text-primary">
        <a
          href="#main"
          className="sr-only z-50 rounded-sm bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <aside className="hidden border-r border-border bg-sidebar lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col">
          {sidebarBody()}
        </aside>

        <Sheet open={navOpen} onOpenChange={setNavOpen}>
          <SheetContent side="left" className="gap-0 p-0" showCloseButton={false}>
            <SheetTitle className="sr-only">Admin navigation</SheetTitle>
            {sidebarBody(() => setNavOpen(false))}
          </SheetContent>
        </Sheet>

        <div className="lg:pl-64">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-canvas px-2 sm:px-4 lg:px-6">
            <Button
              variant="ghost"
              size="icon"
              className="text-text-primary lg:hidden"
              aria-label="Open navigation"
              onClick={() => setNavOpen(true)}
            >
              <ListIcon size={22} />
            </Button>
            <Link href="/admin" className="lg:hidden" aria-label="Admin dashboard">
              <LogoMark size={28} />
            </Link>
            <p className="ml-1 min-w-0 truncate type-title text-text-primary">{title}</p>
            <AdminSearch className="ml-auto w-11 justify-center px-0 sm:w-64 sm:justify-start sm:px-3 lg:w-80" />
          </header>
          <main id="main" className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 lg:px-8">
            {blocked ? <SuperAdminOnly title={title} /> : children}
          </main>
        </div>
      </div>
    </AdminViewerProvider>
  )
}

function SuperAdminOnly({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-border bg-surface p-6">
      <LockKeyIcon size={24} className="text-text-muted" aria-hidden />
      <h1 className="type-headline text-text-primary">{title} is for super admins</h1>
      <p className="max-w-prose type-body-dense text-text-secondary">
        Your role is Co-admin. The API behind this page only accepts the Admin role, so it
        isn’t shown to you. Ask a super admin if you need a change made here.
      </p>
      <Button asChild variant="secondary" size="sm">
        <Link href="/admin">Back to dashboard</Link>
      </Button>
    </div>
  )
}

/**
 * Consoles this account can also open: the club console and brand portal (by role), and the
 * AI admin console when `GET /admin/ai/session` accepts the account. The section label is
 * hidden when there is nothing to link to.
 */
function OtherConsoles({
  items,
  askAi,
  onNavigate,
}: {
  items: {
    label: string
    href: string
    icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean }>
  }[]
  askAi: boolean
  onNavigate?: () => void
}) {
  const ai = useAiConsoleAccess(askAi)
  if (items.length === 0 && !ai) return null
  return (
    <div className="flex flex-col gap-1">
      <p className="px-3 pb-1 type-label text-text-muted">Other consoles</p>
      {items.map(({ label, href, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          className="flex min-h-11 items-center gap-3 rounded-md px-3 font-display text-sm font-semibold text-text-secondary transition-colors hover:bg-elevated hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          <Icon size={20} aria-hidden />
          {label}
        </Link>
      ))}
      {ai && <AiConsoleLink onNavigate={onNavigate} />}
    </div>
  )
}
