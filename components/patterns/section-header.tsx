import * as React from 'react'

import { cn } from '@/lib/utils'

/**
 * Section heading (h2 by default) with optional eyebrow, description and one trailing action
 * (e.g. a "See all" link). Uses type-section.
 */
export interface SectionHeaderProps {
  title: React.ReactNode
  eyebrow?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  as?: 'h2' | 'h3'
  id?: string
  className?: string
}

export function SectionHeader({
  title,
  eyebrow,
  description,
  action,
  as: Heading = 'h2',
  id,
  className,
}: SectionHeaderProps) {
  return (
    <div
      data-slot="section-header"
      className={cn('flex items-end justify-between gap-4 pb-3', className)}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        {eyebrow && <p className="type-eyebrow">{eyebrow}</p>}
        <Heading id={id} className="type-section text-text-primary">
          {title}
        </Heading>
        {description && (
          <p className="type-body-dense text-text-secondary">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
