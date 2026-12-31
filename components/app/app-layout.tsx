'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  CaretUpDownIcon,
  CheckIcon,
  ListIcon,
  PaletteIcon,
  PlusIcon,
  ShieldCheckIcon,
  SignOutIcon,
  StorefrontIcon,
  UserIcon,
} from '@phosphor-icons/react'

import { AiCoPilot } from '@/components/ai/AiCoPilot'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { ColorSchemePicker } from '@/components/patterns/color-scheme-picker'
import { ErrorState } from '@/components/patterns/error-state'
import { Logo, LogoMark } from '@/components/patterns/logo'
import { NoConsoleAccess } from '@/components/patterns/no-console-access'
import { SidebarNav } from '@/components/patterns/sidebar-nav'
import {
  APP_CREATE_ACTIONS,
  APP_NAV_GROUPS,
  APP_PRIMARY_NAV,
  appRouteTitle,
} from '@/config/nav/app-nav'
import { isNavItemActive } from '@/config/nav/types'
import { otherManagedClubs, useClubContext } from '@/contexts/club-context'
import { useTenantContext } from '@/contexts/tenant-context'
import { useGetMyBusinessesQuery } from '@/features/business/api'
import { ADMIN_ROLES, BRAND_PORTAL_ROLES } from '@/core/auth/roles'
import { CLUB_MANAGE_PERMISSION_CODES, useCan } from '@/core/auth/use-can'
import { useGetClubQuery } from '@/features/clubs/api'
import { NotificationsBell } from '@/features/notifications/components/notifications-bell'
import { signOutAndReset } from '@/lib/sign-out'
import { useSchemeScope } from '@/lib/theme/use-color-scheme'
import { hasAnyRole, useAuth } from '@/lib/use-auth'
import { cn } from '@/lib/utils'
import { initials } from '@/shared/lib/initials'

interface AppLayoutProps {
  children: React.ReactNode
}

/**
 * Club console shell (club managers). Access: a club-manage permission on the active club, or
 * a platform Admin/Co-admin role (the admin console links here to open any club or ride, and
 * an admin often has no active club, so useCan alone would read []). Page-level gates
 * (canManageClub on the page's own club payload) still protect the manage tabs. Signed-in
 * users without either get <NoConsoleAccess> (riders use the mobile app; owner decision 4),
 * never a redirect loop. A failed club details load shows a retry, not the rider screen.
 *
 * Nav lives in config/nav/app-nav.ts. The header bell (features/notifications) shows the real
 * /notifications/unread-count and links to /notifications.
 */
export function AppLayout({ children }: AppLayoutProps) {
  useSchemeScope()
  const pathname = usePathname()
  const router = useRouter()
  const { user, hasSession, isPending, loadError: authError, retry: retryAuth } = useAuth()
  const tenant = useTenantContext()
  const {
    club: activeClub,
    clubs,
    selectClub,
    loading: clubsLoading,
    loadError: clubsError,
    reload: reloadClubs,
  } = useClubContext()
  // Same details query the club context reads (shared RTK cache). Needed to know when the
  // permission set behind `hasManagerAccess` has settled, so a manager is never shown the
  // no-access screen mid-load.
  const {
    isLoading: clubDetailsLoading,
    isFetching: clubDetailsFetching,
    isError: clubDetailsError,
    error: clubDetailsErr,
    refetch: refetchClubDetails,
  } = useGetClubQuery(activeClub?.id ?? '', { skip: !activeClub?.id })
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [appearanceOpen, setAppearanceOpen] = useState(false)

  const hasManagerAccess = useCan(...CLUB_MANAGE_PERMISSION_CODES)
  const hasBrandRole = hasAnyRole(user, ...BRAND_PORTAL_ROLES)
  // A Member or custom-role teammate has no brand role, only a place on the team.
  const { data: myBusinesses } = useGetMyBusinessesQuery(undefined, {
    skip: !user || hasBrandRole,
  })
  const hasBrandAccess = hasBrandRole || !!myBusinesses?.length
  const isAdmin = hasAnyRole(user, ...ADMIN_ROLES)
  const gateSettled =
    !clubsLoading && (!activeClub || !clubDetailsLoading || clubDetailsError)

  useEffect(() => {
    if (!isPending && !hasSession && !authError)
      router.replace(`/login?next=${encodeURIComponent(pathname)}`)
  }, [isPending, hasSession, authError, router, pathname])

  const handleSignOut = () => void signOutAndReset('/')

  // Nobody could be asked who this is (server restarting, offline). Bouncing to sign-in would
  // loop, since the cookie is still there, and the skeleton would stay up for good.
  if (authError) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <ErrorState
          variant="screen"
          what="reach Revvie"
          error={authError}
          onRetry={() => {
            retryAuth()
            // The club list failed in the same outage; one click brings both back.
            void reloadClubs()
          }}
        />
      </div>
    )
  }

  if (isPending || !hasSession || (hasSession && !user) || !gateSettled) {
    return <ShellSkeleton />
  }

  if (!user) return <ShellSkeleton />

  if (!hasManagerAccess && !isAdmin) {
    // Without the club list there is no telling a manager from a rider.
    if (clubsError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-canvas">
          <ErrorState
            variant="screen"
            what="load your club"
            error={clubsError}
            onRetry={reloadClubs}
          />
        </div>
      )
    }
    // A transient details failure (5xx, timeout, offline) is not a lack of permission.
    const detailsStatus = (clubDetailsErr as { status?: unknown } | undefined)?.status
    if (clubDetailsError && ![401, 403, 404].includes(Number(detailsStatus))) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-canvas">
          <ErrorState
            variant="screen"
            what="load your club"
            error={clubDetailsErr}
            onRetry={refetchClubDetails}
            retrying={clubDetailsFetching}
          />
        </div>
      )
    }
    const alternatives = [
      ...(hasBrandAccess ? [{ label: 'Brand portal', href: '/brand/dashboard' }] : []),
      ...(isAdmin ? [{ label: 'Admin console', href: '/admin' }] : []),
    ]
    return (
      <NoConsoleAccess
        account={user.email ?? user.name}
        alternatives={alternatives}
        otherClubs={otherManagedClubs(clubs, activeClub?.id)}
        onSelectClub={selectClub}
        onSignOut={handleSignOut}
      />
    )
  }

  const consoleName = tenant.type === 'CLUB' && tenant.name ? tenant.name : 'Club console'
  const displayName = user.name || user.email || 'Your account'

  const sidebarBody = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-border px-4">
        <Logo href="/home" caption={consoleName} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
        {clubs.length > 0 && (
          <ClubSwitcher
            clubs={clubs}
            activeId={activeClub?.id}
            locked={tenant.type === 'CLUB'}
            onSelect={selectClub}
            onCreate={() => {
              onNavigate?.()
              router.push('/clubs/create')
            }}
          />
        )}

        <SidebarNav groups={APP_NAV_GROUPS} pathname={pathname} onNavigate={onNavigate} />

        {(hasBrandAccess || isAdmin) && (
          <div className="flex flex-col gap-1">
            <p className="px-3 pb-1 type-label text-text-muted">Other consoles</p>
            {hasBrandAccess && (
              <PortalLink
                href="/brand/dashboard"
                icon={StorefrontIcon}
                label="Brand portal"
                onNavigate={onNavigate}
              />
            )}
            {isAdmin && (
              <PortalLink
                href="/admin"
                icon={ShieldCheckIcon}
                label="Admin console"
                onNavigate={onNavigate}
              />
            )}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-border p-3">
        <AccountMenu
          name={displayName}
          email={user.email}
          image={user.image}
          onAppearance={() => setAppearanceOpen(true)}
          onSignOut={handleSignOut}
        />
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-canvas text-text-primary">
      {/* Desktop sidebar */}
      <aside className="hidden border-r border-border bg-sidebar lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col">
        {sidebarBody()}
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent
          side="left"
          className="gap-0 p-0"
          showCloseButton={false}
          // Any link closes the drawer, the logo and the account menu included (the menu is
          // portalled, but its clicks still bubble here).
          onClick={(e) => {
            if ((e.target as Element).closest('a[href]')) setMobileNavOpen(false)
          }}
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          {sidebarBody(() => setMobileNavOpen(false))}
        </SheetContent>
      </Sheet>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-canvas px-2 sm:px-4 lg:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="text-text-primary lg:hidden"
            aria-label="Open navigation"
            onClick={() => setMobileNavOpen(true)}
          >
            <ListIcon size={22} />
          </Button>
          <Link href="/home" className="lg:hidden" aria-label="Revvie home">
            <LogoMark size={28} />
          </Link>
          <p className="ml-1 truncate type-title text-text-primary">
            {appRouteTitle(pathname)}
          </p>

          <div className="ml-auto flex items-center gap-2">
            <NotificationsBell />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="secondary">
                  <PlusIcon size={18} weight="bold" />
                  <span className="hidden sm:inline">Create</span>
                  <span className="sr-only sm:hidden">Create</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-48">
                {APP_CREATE_ACTIONS.map((a) => (
                  <DropdownMenuItem key={a.href} asChild>
                    <Link href={a.href}>{a.label}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Link
              href="/profile"
              aria-label="Your profile"
              className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary lg:hidden"
            >
              <Avatar className="size-9">
                {user.image && <AvatarImage src={user.image} alt="" />}
                <AvatarFallback>{initials(user.name || user.email)}</AvatarFallback>
              </Avatar>
            </Link>
          </div>
        </header>

        {/* pb on desktop too: the floating Revvie AI launcher (bottom-right) must not cover
            the last row of a page (submit buttons, pagination). On phones it floats above the
            bottom bar, so it reaches 124px up and needs more room. */}
        <main id="main" className="pb-32 lg:pb-24">
          {children}
        </main>
      </div>

      {/* Mobile bottom bar: the first five primary destinations */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-canvas pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid h-16 grid-cols-5">
          {APP_PRIMARY_NAV.slice(0, 5).map((item) => {
            const active = isNavItemActive(item, pathname)
            const Icon = item.icon
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-full flex-col items-center justify-center gap-1 font-display text-[11px] transition-colors',
                    active
                      ? 'font-bold text-text-primary'
                      : 'font-semibold text-text-muted hover:text-text-primary',
                  )}
                >
                  <Icon
                    size={22}
                    weight={active ? 'fill' : 'regular'}
                    className={active ? 'text-brand-primary' : undefined}
                    aria-hidden
                  />
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <Dialog open={appearanceOpen} onOpenChange={setAppearanceOpen}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>Appearance</DialogTitle>
            <DialogDescription>
              Colour scheme for the club console and brand portal.
            </DialogDescription>
          </DialogHeader>
          <ColorSchemePicker />
        </DialogContent>
      </Dialog>

      <AiCoPilot />
    </div>
  )
}

function ShellSkeleton() {
  return (
    <div className="min-h-dvh bg-canvas" role="status" aria-label="Loading">
      <aside className="hidden border-r border-border lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:gap-2 lg:p-3">
        <Skeleton className="mb-3 h-10 w-36" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-full rounded-md" />
        ))}
      </aside>
      <div className="lg:pl-64">
        <div className="h-14 border-b border-border" />
        <div className="mx-auto max-w-6xl space-y-4 px-4 py-6 md:px-6 lg:px-8">
          <Skeleton className="h-9 w-56" />
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-36 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  )
}

function ClubSwitcher({
  clubs,
  activeId,
  locked,
  onSelect,
  onCreate,
}: {
  clubs: {
    id: string
    name: string
    memberCount?: number | null
    image?: string | null
  }[]
  activeId?: string
  locked: boolean
  onSelect: (id: string) => void
  onCreate: () => void
}) {
  const active = clubs.find((c) => c.id === activeId) ?? clubs[0]
  const row = (
    <>
      <Avatar className="size-8 rounded-sm">
        {active?.image && <AvatarImage src={active.image} alt="" />}
        <AvatarFallback className="rounded-sm text-xs">
          {initials(active?.name)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate font-display text-sm font-semibold text-text-primary">
          {active?.name ?? 'Select a club'}
        </span>
        {typeof active?.memberCount === 'number' && (
          <span className="block type-caption tabular-nums text-text-muted">
            {active.memberCount.toLocaleString('en-IN')} member
            {active.memberCount === 1 ? '' : 's'}
          </span>
        )}
      </span>
    </>
  )

  if (locked || clubs.length < 2) {
    return (
      <div className="flex min-h-12 items-center gap-2.5 rounded-md border border-border bg-elevated px-2.5 py-2">
        {row}
      </div>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex min-h-12 w-full items-center gap-2.5 rounded-md border border-border bg-elevated px-2.5 py-2 transition-colors hover:bg-surface-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          aria-label={`Active club: ${active?.name ?? 'none'}. Switch club`}
        >
          {row}
          <CaretUpDownIcon size={16} className="shrink-0 text-text-muted" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel>Your clubs</DropdownMenuLabel>
        {clubs.map((c) => (
          <DropdownMenuItem key={c.id} onSelect={() => onSelect(c.id)}>
            <span className="min-w-0 flex-1 truncate">{c.name}</span>
            {c.id === active?.id && (
              <CheckIcon size={16} className="text-brand-primary" aria-label="Active" />
            )}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onCreate}>
          <PlusIcon size={16} aria-hidden />
          Create a club
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function PortalLink({
  href,
  icon: Icon,
  label,
  onNavigate,
}: {
  href: string
  icon: typeof StorefrontIcon
  label: string
  onNavigate?: () => void
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="flex min-h-11 items-center gap-3 rounded-md px-3 font-display text-sm font-semibold text-text-secondary transition-colors hover:bg-elevated hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
    >
      <Icon size={20} aria-hidden />
      {label}
    </Link>
  )
}

function AccountMenu({
  name,
  email,
  image,
  onAppearance,
  onSignOut,
}: {
  name: string
  email: string | null
  image: string | null
  onAppearance: () => void
  onSignOut: () => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex min-h-12 w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          <Avatar className="size-9">
            {image && <AvatarImage src={image} alt="" />}
            <AvatarFallback>{initials(name)}</AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-display text-sm font-semibold text-text-primary">
              {name}
            </span>
            {/* A rider with no name is already labelled by their email. */}
            {email && email !== name && (
              <span className="block truncate type-caption text-text-muted">{email}</span>
            )}
          </span>
          <CaretUpDownIcon size={16} className="shrink-0 text-text-muted" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-56">
        <DropdownMenuItem asChild>
          <Link href="/profile">
            <UserIcon size={18} aria-hidden />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onAppearance}>
          <PaletteIcon size={18} aria-hidden />
          Appearance
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onSignOut}>
          <SignOutIcon size={18} aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
