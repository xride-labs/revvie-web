'use client'

import * as React from 'react'
import { MagnifyingGlassIcon as Search, XIcon as X } from '@phosphor-icons/react'

import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

/**
 * Toolbar above a list/table (01 §4.4): search on the left, filters in the middle, the primary
 * action right-aligned. Filters must actually filter the results; no decorative chips.
 *
 *   <Toolbar
 *     search={<SearchInput value={q} onValueChange={setQ} placeholder="Search clubs" />}
 *     filters={<Select ...>}
 *     actions={<Button>New club</Button>}
 *   />
 */
export function Toolbar({
  search,
  filters,
  actions,
  className,
  children,
}: {
  search?: React.ReactNode
  filters?: React.ReactNode
  actions?: React.ReactNode
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div
      data-slot="toolbar"
      role="toolbar"
      className={cn('flex flex-col gap-3 pb-4 md:flex-row md:items-center', className)}
    >
      {search && <div className="w-full md:max-w-sm">{search}</div>}
      {filters && <div className="flex flex-wrap items-center gap-2">{filters}</div>}
      {children}
      {actions && <div className="flex items-center gap-2 md:ml-auto">{actions}</div>}
    </div>
  )
}

/** Alias kept for readability where a toolbar holds only filters. */
export const FilterBar = Toolbar

/**
 * Search field with a clear button. `debounceMs` delays `onValueChange` (the input itself
 * stays responsive) so list queries are not fired on every keystroke.
 */
export function SearchInput({
  value,
  onValueChange,
  debounceMs = 0,
  placeholder = 'Search',
  className,
  'aria-label': ariaLabel,
  ...props
}: Omit<React.ComponentProps<'input'>, 'value' | 'onChange'> & {
  value: string
  onValueChange: (value: string) => void
  debounceMs?: number
}) {
  const [local, setLocal] = React.useState(value)
  const onChangeRef = React.useRef(onValueChange)
  React.useEffect(() => {
    onChangeRef.current = onValueChange
  }, [onValueChange])
  // Follow outside changes to value (e.g. a reset) without an effect.
  const [prevValue, setPrevValue] = React.useState(value)
  if (value !== prevValue) {
    setPrevValue(value)
    setLocal(value)
  }
  React.useEffect(() => {
    if (local === value) return
    if (!debounceMs) return onChangeRef.current(local)
    const t = setTimeout(() => onChangeRef.current(local), debounceMs)
    return () => clearTimeout(t)
  }, [local, value, debounceMs])

  return (
    <div className={cn('relative', className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-text-muted"
      />
      <Input
        type="search"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className="pr-11 pl-10 [&::-webkit-search-cancel-button]:hidden"
        {...props}
      />
      {local && (
        <button
          type="button"
          onClick={() => {
            setLocal('')
            onChangeRef.current('')
          }}
          aria-label="Clear search"
          className="absolute top-1/2 right-1 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-sm text-text-muted hover:text-text-primary focus-visible:outline-2 focus-visible:outline-brand-primary"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}
