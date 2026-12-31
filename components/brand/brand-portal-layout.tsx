'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  CaretUpDownIcon,
  CheckIcon,
  ListIcon,
  PaletteIcon,
  ShieldCheckIcon,
  SignOutIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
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
import { SidebarNav } from '@/components/patterns/sidebar-nav'
import {
  BRAND_CATEGORY_LABEL,
  brandRouteTitle,
  getBrandNavGroups,
} from '@/config/nav/brand-nav'
import { useBusinessContext } from '@/contexts/business-context'
import { canEnterBrandPortal, canViewBrandRoute } from './brand-access'
import { useTenantContext } from '@/contexts/tenant-context'
import { CLUB_PORTAL_ROLES, ROLES } from '@/core/auth/roles'
import { signOutAndReset } from '@/lib/sign-out'
import { useSchemeScope } from '@/lib/theme/use-color-scheme'
import { hasAnyRole, useAuth } from '@/lib/use-auth'
import { initials } from '@/shared/lib/initials'

const ONBOARD_PATH = '/brand/onboard'

const VERIFICATION: Record<
  string,
  { label: string; tone: 'live' | 'info' | 'danger' | 'neutral' }
> = {
  APPROVED: { label: 'Verified', tone: 'live' },
  SUBMITTED: { label: 'In review', tone: 'info' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
  PENDING: { label: 'Not verified', tone: 'neutral' },
}

const CONSOLE_LINK_CLASS =
  'flex min-h-11 items-center gap-3 rounded-md px-3 font-display text-sm font-semibold text-text-secondary transition-colors hover:bg-elevated hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary'

/**
 * Brand portal shell (brand owners and their team). Nav lives in config/nav/brand-nav.ts and
 * is filtered by the viewer's business permissions (brand-access.ts). Users on no business
 * team are sent to onboarding. There is no header bell: the notifications page
 * (/notifications) lives in the club console shell, and customer inquiries live under Messages.
 */
export function BrandPortalLayout({ children }: { children: React.ReactNode }) {
  useSchemeScope()
  const pathname = usePathname()
  const router = useRouter()
  const { user, hasSession, isPending, loadError: authError, retry: retryAuth } = useAuth()
  const tenant = useTenantContext()
  const {
    business,
    businesses,
    loading: businessLoading,
    loadError,
    reload,
    selectBusiness,
    permissions,
    role,
  } = useBusinessContext()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [appearanceOpen, setAppearanceOpen] = useState(false)

  const isAdmin = hasAnyRole(user, ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.CO_ADMIN)
  // Same rule as the admin shell's "Other consoles": a brand-only account would land on the
  // rider screen at /home, so the link is only for club-portal roles (admins included).
  const hasClubConsole = hasAnyRole(user, ...CLUB_PORTAL_ROLES)
  const isOnboardPath = pathname === ONBOARD_PATH
  const canEnter = canEnterBrandPortal(businesses)

  useEffect(() => {
    if (isPending || businessLoading || authError) return
    if (!hasSession) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`)
      return
    }
    if (!user || isOnboardPath || loadError) return
    if (!canEnter) router.push(ONBOARD_PATH)
  }, [
    user,
    hasSession,
    isPending,
    businessLoading,
    authError,
    loadError,
    canEnter,
    isOnboardPath,
    router,
    pathname,
  ])

  // Nobody could be asked who this is (server restarting, offline): that is not a sign-out.
  if (authError) {
    return (
      <main id="main" className="min-h-dvh bg-canvas">
        <ErrorState
          variant="screen"
          what="reach Revvie"
          error={authError}
          onRetry={() => {
            retryAuth()
            // The list failed in the same outage; one click brings both back.
            void reload()
          }}
        />
      </main>
    )
  }
  if (isPending || (hasSession && !user) || businessLoading) return <BrandShellSkeleton />
  // Without the list nobody knows whether this person has a business, so do not send them
  // to set up a second one.
  if (loadError && hasSession) {
    return (
      <main id="main" className="min-h-dvh bg-canvas">
        <ErrorState
          variant="screen"
          what="load your business"
          error={loadError}
          onRetry={reload}
        />
      </main>
    )
  }
  if (isOnboardPath) return <>{children}</>
  if (!user) return <BrandShellSkeleton />

  const categories = (business?.categories ?? []) as string[]
  // Hide pages whose API the viewer cannot call (components/brand/brand-access.ts). Until
  // the permission set has loaded, show the full nav rather than flicker items away.
  const viewer = { permissions, role }
  const permissionsKnown = permissions.length > 0 || role !== null
  const navGroups = getBrandNavGroups(categories)
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !permissionsKnown || canViewBrandRoute(item.href, viewer),
      ),
    }))
    .filter((group) => group.items.length > 0)
  const categoryLabel = BRAND_CATEGORY_LABEL[categories[0] ?? 'BRAND'] ?? 'Brand'
  const verification =
    VERIFICATION[business?.verification ?? 'PENDING'] ?? VERIFICATION.PENDING
  const canSwitch =
    businesses.length > 1 && tenant.type !== 'BRAND' && tenant.type !== 'BUSINESS'
  const handleSignOut = () => void signOutAndReset('/login')

  const businessRow = (
    <>
      <Avatar className="size-8 rounded-sm">
        {business?.logoUrl && <AvatarImage src={business.logoUrl} alt="" />}
        <AvatarFallback className="rounded-sm text-xs">
          {initials(business?.displayName ?? tenant.name ?? 'Brand')}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate font-display text-sm font-semibold text-text-primary">
          {business?.displayName ?? (tenant.name || 'Brand portal')}
        </span>
        {/* Wraps, so a long kind of business keeps its line and the badge moves under it. */}
        <span className="flex flex-wrap items-center gap-x-1.5 type-caption text-text-muted">
          {categoryLabel}
          <Badge tone={verification.tone} size="sm">
            {verification.label}
          </Badge>
        </span>
      </span>
    </>
  )

  const sidebarBody = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-border px-4">
        <Logo href="/brand/dashboard" caption="Brand portal" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
        {canSwitch ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex min-h-12 w-full items-center gap-2.5 rounded-md border border-border bg-elevated px-2.5 py-2 transition-colors hover:bg-surface-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                aria-label={`Active business: ${business?.displayName ?? 'none'}. Switch business`}
              >
                {businessRow}
                <CaretUpDownIcon
                  size={16}
                  className="shrink-0 text-text-muted"
                  aria-hidden
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60">
              <DropdownMenuLabel>Your businesses</DropdownMenuLabel>
              {businesses.map((b) => (
                <DropdownMenuItem key={b.id} onSelect={() => selectBusiness(b.id)}>
                  <span className="min-w-0 flex-1 truncate">{b.displayName}</span>
                  {b.id === business?.id && (
                    <CheckIcon
                      size={16}
                      className="text-brand-primary"
                      aria-label="Active"
                    />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <div className="flex min-h-12 items-center gap-2.5 rounded-md border border-border bg-elevated px-2.5 py-2">
            {businessRow}
          </div>
        )}

        <SidebarNav
          groups={navGroups}
          pathname={pathname}
          onNavigate={onNavigate}
          aria-label="Brand portal"
        />

        {(hasClubConsole || isAdmin) && (
          <div className="flex flex-col gap-1">
            <p className="px-3 pb-1 type-label text-text-muted">Other consoles</p>
            {hasClubConsole && (
              <Link href="/home" onClick={onNavigate} className={CONSOLE_LINK_CLASS}>
                <UsersThreeIcon size={20} aria-hidden />
                Club console
              </Link>
            )}
            {isAdmin && (
              <Link href="/admin" onClick={onNavigate} className={CONSOLE_LINK_CLASS}>
                <ShieldCheckIcon size={20} aria-hidden />
                Admin console
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-border p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex min-h-12 w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              <Avatar className="size-9">
                {user.image && <AvatarImage src={user.image} alt="" />}
                <AvatarFallback>{initials(user.name || user.email)}</AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-sm font-semibold text-text-primary">
                  {user.name || user.email || 'Your account'}
                </span>
                {/* Without a name the line above already is the email. */}
                {user.name && user.email && (
                  <span className="block truncate type-caption text-text-muted">
                    {user.email}
                  </span>
                )}
              </span>
              <CaretUpDownIcon
                size={16}
                className="shrink-0 text-text-muted"
                aria-hidden
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-56">
            <DropdownMenuItem onSelect={() => setAppearanceOpen(true)}>
              <PaletteIcon size={18} aria-hidden />
              Appearance
            </DropdownMenuItem>
            <DropdownMenuSeparator />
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
    <div className="min-h-dvh bg-canvas text-text-primary">
      <aside className="hidden border-r border-border bg-sidebar lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col">
        {sidebarBody()}
      </aside>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="gap-0 p-0" showCloseButton={false}>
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
          <Link
            href="/brand/dashboard"
            className="lg:hidden"
            aria-label="Brand dashboard"
          >
            <LogoMark size={28} />
          </Link>
          <p className="ml-1 truncate type-title text-text-primary">
            {brandRouteTitle(pathname)}
          </p>
        </header>
        <main id="main">{children}</main>
      </div>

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
    </div>
  )
}

function BrandShellSkeleton() {
  return (
    <div className="min-h-dvh bg-canvas" role="status" aria-label="Loading">
      <aside className="hidden border-r border-border lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:gap-2 lg:p-3">
        <Skeleton className="mb-3 h-10 w-36" />
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-full rounded-md" />
        ))}
      </aside>
      <div className="lg:pl-64">
        <div className="h-14 border-b border-border" />
        <div className="mx-auto max-w-6xl space-y-4 px-4 py-6 md:px-6 lg:px-8">
          <Skeleton className="h-9 w-56" />
          <div className="grid gap-3 md:grid-cols-3">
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
