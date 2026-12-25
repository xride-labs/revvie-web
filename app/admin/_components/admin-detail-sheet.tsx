'use client'

import * as React from 'react'

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

/**
 * Right side sheet for one record (club, ride, listing, business, report). The list stays in
 * place underneath. Header = optional avatar + title + one line; body scrolls; actions pinned.
 */
export function AdminDetailSheet({
  open,
  onOpenChange,
  title,
  description,
  leading,
  badges,
  children,
  footer,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  leading?: React.ReactNode
  badges?: React.ReactNode
  children?: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[520px]">
        <SheetHeader className="pb-4">
          <div className="flex items-center gap-3">
            {leading}
            <div className="min-w-0">
              <SheetTitle className="truncate">{title}</SheetTitle>
              <SheetDescription className="truncate">
                {description ?? ' '}
              </SheetDescription>
            </div>
          </div>
          {badges && <div className="flex flex-wrap gap-1.5 pt-2">{badges}</div>}
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pb-6">
          {children}
        </div>
        {footer && <SheetFooter className="flex-row flex-wrap">{footer}</SheetFooter>}
      </SheetContent>
    </Sheet>
  )
}
