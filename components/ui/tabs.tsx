'use client'

import * as React from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cva } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Tabs (01 §4.5), two looks:
 * - `variant="segmented"` (alias `default`): 2-4 peer views. Surface container, accent-filled
 *   active segment, 44px items, Chakra Petch 13px.
 * - `variant="line"`: page-level section tabs. Underline style, Chakra Petch 600 14px, active
 *   text-primary with a 2px brand-primary underline; scrolls horizontally when crowded.
 */
function Tabs({
  className,
  orientation = 'horizontal',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        'group/tabs flex gap-4 data-[orientation=horizontal]:flex-col',
        className,
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  'group/tabs-list inline-flex items-center group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col group-data-[orientation=vertical]/tabs:items-stretch',
  {
    variants: {
      variant: {
        default: 'w-fit gap-0.5 rounded-md border border-border bg-surface p-0.5',
        segmented: 'w-fit gap-0.5 rounded-md border border-border bg-surface p-0.5',
        line: 'w-full justify-start gap-6 overflow-x-auto border-b border-border [scrollbar-width:none]',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

function TabsList({
  className,
  variant = 'default',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & {
  variant?: 'default' | 'segmented' | 'line'
}) {
  const v = variant === 'segmented' ? 'default' : variant
  const list = React.useRef<HTMLDivElement>(null)
  const placed = React.useRef('')
  // A crowded line strip scrolls sideways: keep the chosen tab on screen (deep links, phones).
  // Runs after every render because counts arriving in the labels move the tabs.
  React.useEffect(() => {
    const strip = list.current
    const active = strip?.querySelector<HTMLElement>('[role="tab"][data-state="active"]')
    if (!strip || !active) return
    const place = `${active.id}:${active.offsetLeft}:${active.offsetWidth}`
    if (place === placed.current) return
    placed.current = place
    const outer = strip.getBoundingClientRect()
    const inner = active.getBoundingClientRect()
    if (inner.left < outer.left) strip.scrollLeft -= outer.left - inner.left
    else if (inner.right > outer.right) strip.scrollLeft += inner.right - outer.right
  })
  return (
    <TabsPrimitive.List
      ref={list}
      data-slot="tabs-list"
      data-variant={v}
      className={cn(tabsListVariants({ variant: v }), className)}
      {...props}
    />
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex items-center justify-center gap-2 whitespace-nowrap font-display transition-colors duration-[160ms] outline-none disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        // segmented
        'group-data-[variant=default]/tabs-list:min-h-11 group-data-[variant=default]/tabs-list:flex-1 group-data-[variant=default]/tabs-list:rounded-[11px] group-data-[variant=default]/tabs-list:px-4 group-data-[variant=default]/tabs-list:text-[13px] group-data-[variant=default]/tabs-list:font-semibold group-data-[variant=default]/tabs-list:text-text-secondary',
        'group-data-[variant=default]/tabs-list:hover:text-text-primary',
        'group-data-[variant=default]/tabs-list:data-[state=active]:bg-brand-primary-fill group-data-[variant=default]/tabs-list:data-[state=active]:font-bold group-data-[variant=default]/tabs-list:data-[state=active]:text-text-on-accent',
        // line
        'group-data-[variant=line]/tabs-list:min-h-11 group-data-[variant=line]/tabs-list:px-0.5 group-data-[variant=line]/tabs-list:text-sm group-data-[variant=line]/tabs-list:font-semibold group-data-[variant=line]/tabs-list:text-text-secondary',
        'group-data-[variant=line]/tabs-list:hover:text-text-primary group-data-[variant=line]/tabs-list:data-[state=active]:text-text-primary',
        'after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand-primary after:opacity-0 after:transition-opacity group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100',
        'group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start',
        className,
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('flex-1 outline-none', className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
