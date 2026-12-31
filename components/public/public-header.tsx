'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ListIcon } from '@phosphor-icons/react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Logo } from '@/components/patterns/logo'
import { DOWNLOAD_HREF } from '@/config/site'
import { useAuth } from '@/lib/use-auth'
import { cn } from '@/lib/utils'
import { initials } from '@/shared/lib/initials'

/**
 * Public top bar (01 §4.11) for the public browsing pages (/marketplace, /events) and other
 * public routes that want it. canvas + bottom border, Chakra Petch links with a 2px accent
 * underline on the active one, one primary CTA. Below `lg` the links move into a side sheet.
 */
export const PUBLIC_NAV = [
  { label: 'Marketplace', href: '/marketplace' },
  { label: 'Events', href: '/events' },
  { label: 'Get the app', href: DOWNLOAD_HREF },
] as const

export function PublicHeader() {
  const pathname = usePathname()
  const { user, isAuthenticated, isPending } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border bg-canvas">
      <div className="mx-auto flex h-full max-w-[80rem] items-center gap-6 px-4 lg:px-6">
        <Logo href="/" />

        <nav aria-label="Main" className="hidden h-full items-center gap-6 lg:flex">
          {PUBLIC_NAV.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={cn(
                'relative flex h-full items-center font-display text-[15px] font-semibold transition-colors',
                'after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand-primary after:opacity-0',
                isActive(link.href)
                  ? 'text-text-primary after:opacity-100'
                  : 'text-text-secondary hover:text-text-primary',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {isPending ? (
            <Skeleton className="h-9 w-20" />
          ) : isAuthenticated ? (
            <Link
              href="/home"
              aria-label="Open your console"
              className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              <Avatar className="size-9">
                {user?.image && <AvatarImage src={user.image} alt="" />}
                <AvatarFallback>{initials(user?.name || user?.email)}</AvatarFallback>
              </Avatar>
            </Link>
          ) : (
            <Button asChild size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="text-text-primary lg:hidden"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
          >
            <ListIcon size={22} />
          </Button>
        </div>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>
          <nav aria-label="Main" className="flex flex-col gap-1 px-3">
            {PUBLIC_NAV.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                aria-current={isActive(link.href) ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 items-center rounded-md px-3 font-display text-base font-semibold transition-colors',
                  isActive(link.href)
                    ? 'bg-brand-primary-soft text-text-primary'
                    : 'text-text-secondary hover:bg-elevated hover:text-text-primary',
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  )
}
