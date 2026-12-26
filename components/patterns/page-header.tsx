import * as React from 'react'
import Link from 'next/link'
import { ArrowLeftIcon as ArrowLeft } from '@phosphor-icons/react/ssr'

import { cn } from '@/lib/utils'

/**
 * Page title block (01 §4.11 "large title"): optional back link, optional eyebrow, h1 in
 * type-display-lg (sentence case), optional description, actions on the right (at most one
 * filled primary). Every console page starts with exactly one PageHeader.
 */
export interface PageHeaderProps {
  title: React.ReactNode
  description?: React.ReactNode
  /** One short uppercase line above the title (rendered with type-eyebrow). */
  eyebrow?: React.ReactNode
  /** Right-aligned actions: buttons, menus. */
  actions?: React.ReactNode
  back?: { href: string; label: string }
  /** Extra row under the header, e.g. line tabs. */
  children?: React.ReactNode
  className?: string
}

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  back,
  children,
  className,
}: PageHeaderProps) {
  return (
    <header data-slot="page-header" className={cn('flex flex-col gap-4 pb-5', className)}>
      {back && (
        <Link
          href={back.href}
          className="-ml-1 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-sm px-1 font-display text-sm font-semibold text-text-secondary transition-colors hover:text-text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          {eyebrow && <p className="type-eyebrow">{eyebrow}</p>}
          <h1 className="type-display-lg break-words text-text-primary">{title}</h1>
          {description && (
            <p className="max-w-[68ch] font-sans text-sm leading-[22px] text-text-secondary">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
      {children}
    </header>
  )
}
