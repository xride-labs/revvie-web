'use client'

import * as React from 'react'

import { cn } from '@/lib/utils'

/**
 * Dense data table (01 §4.4). Put it in ONE <Card padding="none" className="overflow-hidden">;
 * the table scrolls horizontally inside it. Header = type-label, text-muted; rows 48px min,
 * hairline dividers, hover elevated, selected brand-primary-soft. Numbers: <TableCell numeric>.
 * Helpers for sorting / pagination / row actions live in components/patterns/data-table.tsx.
 */
function Table({ className, ...props }: React.ComponentProps<'table'>) {
  return (
    <div data-slot="table-container" className="relative w-full overflow-x-auto">
      <table
        data-slot="table"
        className={cn('w-full caption-bottom border-collapse type-body-dense', className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  return (
    <thead
      data-slot="table-header"
      className={cn(
        'bg-surface [&_tr]:border-b [&_tr]:border-border [&_tr:hover]:bg-transparent',
        className,
      )}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return (
    <tbody
      data-slot="table-body"
      className={cn('[&_tr:last-child]:border-0', className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<'tfoot'>) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        'border-t border-border bg-surface font-medium [&>tr]:last:border-b-0',
        className,
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        'border-b border-hairline transition-colors hover:bg-elevated data-[state=selected]:bg-brand-primary-soft',
        className,
      )}
      {...props}
    />
  )
}

function TableHead({
  className,
  numeric,
  ...props
}: React.ComponentProps<'th'> & { numeric?: boolean }) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        'h-11 px-3 text-left align-middle whitespace-nowrap type-label text-text-muted [&:has([role=checkbox])]:w-10 [&:has([role=checkbox])]:pr-0',
        numeric && 'text-right',
        className,
      )}
      {...props}
    />
  )
}

function TableCell({
  className,
  numeric,
  primary,
  ...props
}: React.ComponentProps<'td'> & {
  numeric?: boolean
  /** The row's name column: on phones it takes the width the other columns leave and truncates. */
  primary?: boolean
}) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        'h-12 px-3 py-2 align-middle whitespace-nowrap text-text-primary [&:has([role=checkbox])]:pr-0',
        numeric && 'text-right font-display font-semibold tabular-nums',
        primary && 'max-sm:w-full max-sm:max-w-0',
        className,
      )}
      {...props}
    />
  )
}

function TableCaption({ className, ...props }: React.ComponentProps<'caption'>) {
  return (
    <caption
      data-slot="table-caption"
      className={cn('mt-3 type-caption text-text-muted', className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
