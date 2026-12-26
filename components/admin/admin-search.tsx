'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { MagnifyingGlassIcon } from '@phosphor-icons/react'

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useAdminGlobalSearchQuery,
  type SearchGroup,
} from '@/features/admin/api/search'
import { cn } from '@/lib/utils'

const MIN_CHARS = 2

/**
 * Header search across users, clubs and rides, backed by the admin list endpoints'
 * `search` parameter. Opens with the button, Ctrl/Cmd+K or "/". Results jump to the admin
 * list filtered by the match (users open straight into their detail panel).
 */
export function AdminSearch({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        !!target &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search users, clubs and rides"
        aria-keyshortcuts="Control+K /"
        className={cn(
          'flex min-h-11 items-center gap-2.5 rounded-sm border border-border bg-elevated px-3 text-left transition-colors hover:bg-surface-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary pointer-fine:min-h-10',
          className,
        )}
      >
        <MagnifyingGlassIcon size={18} className="shrink-0 text-text-muted" aria-hidden />
        <span className="hidden flex-1 truncate type-body-dense text-text-muted sm:inline">
          Search users, clubs, rides
        </span>
        <kbd className="ml-auto hidden rounded-xs border border-border px-1.5 font-sans text-xs text-text-muted md:inline">
          /
        </kbd>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="lg" className="gap-0 overflow-hidden p-0" showCloseButton={false}>
          <DialogTitle className="sr-only">Search the admin console</DialogTitle>
          <DialogDescription className="sr-only">
            Find users, clubs and rides by name, email or title.
          </DialogDescription>
          {open && <SearchPanel onDone={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  )
}

function SearchPanel({ onDone }: { onDone: () => void }) {
  const router = useRouter()
  const [input, setInput] = useState('')
  const [term, setTerm] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setTerm(input.trim()), 250)
    return () => clearTimeout(t)
  }, [input])

  const ready = term.length >= MIN_CHARS
  const { data, isFetching } = useAdminGlobalSearchQuery(term, { skip: !ready })

  const go = (href: string) => {
    onDone()
    router.push(href)
  }
  const q = encodeURIComponent(term)

  return (
    <Command shouldFilter={false} label="Admin search" className="rounded-none">
      <CommandInput
        value={input}
        onValueChange={setInput}
        placeholder="Search by name, email or ride title"
        autoFocus
      />
      <CommandList className="max-h-[min(60vh,420px)]">
        {!ready ? (
          <p className="px-4 py-6 type-body-dense text-text-secondary">
            Type at least {MIN_CHARS} characters. Searches users (name, username, email), clubs
            (name) and rides (title, description, start).
          </p>
        ) : !data || isFetching ? (
          <div className="space-y-2 p-3" role="status" aria-label="Searching">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-sm" />
            ))}
          </div>
        ) : (
          <>
            <CommandEmpty>No users, clubs or rides match “{term}”.</CommandEmpty>
            <Group
              heading="Users"
              group={data.users}
              seeAll={() => go(`/admin/users?q=${q}`)}
              render={(u) => (
                <CommandItem
                  key={u.id}
                  value={`user-${u.id}`}
                  onSelect={() => go(`/admin/users?user=${encodeURIComponent(u.id)}`)}
                >
                  <span className="min-w-0 flex-1 truncate">{u.name || 'No name'}</span>
                  <span className="truncate type-caption text-text-muted">
                    {u.email ?? u.username ?? '—'}
                  </span>
                </CommandItem>
              )}
            />
            <Group
              heading="Clubs"
              group={data.clubs}
              seeAll={() => go(`/admin/clubs?q=${q}`)}
              render={(c) => (
                <CommandItem
                  key={c.id}
                  value={`club-${c.id}`}
                  onSelect={() => go(`/admin/clubs?q=${encodeURIComponent(c.name)}`)}
                >
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  <span className="truncate type-caption text-text-muted">
                    {[c.location, c.verified ? 'Verified' : 'Not verified']
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </CommandItem>
              )}
            />
            <Group
              heading="Rides"
              group={data.rides}
              seeAll={() => go(`/admin/rides?q=${q}`)}
              render={(r) => (
                <CommandItem
                  key={r.id}
                  value={`ride-${r.id}`}
                  onSelect={() => go(`/admin/rides?q=${encodeURIComponent(r.title)}`)}
                >
                  <span className="min-w-0 flex-1 truncate">{r.title}</span>
                  <span className="truncate type-caption text-text-muted">
                    {r.startLocation}
                  </span>
                </CommandItem>
              )}
            />
          </>
        )}
      </CommandList>
    </Command>
  )
}

function Group<T>({
  heading,
  group,
  render,
  seeAll,
}: {
  heading: string
  group: SearchGroup<T>
  render: (item: T) => React.ReactNode
  seeAll: () => void
}) {
  if (!group.ok) {
    return (
      <CommandGroup heading={heading} forceMount>
        <p className="px-3 py-2 type-caption text-error-text" role="alert">
          Couldn’t search {heading.toLowerCase()}
          {group.error.status === 403 ? ': your role can’t list them.' : '. Try again.'}
        </p>
      </CommandGroup>
    )
  }
  if (group.items.length === 0) return null
  return (
    <CommandGroup heading={`${heading} · ${group.total.toLocaleString('en-IN')}`}>
      {group.items.map(render)}
      {group.total > group.items.length && (
        <CommandItem value={`${heading}-all`} onSelect={seeAll}>
          <span className="text-brand-primary-text">
            See all {group.total.toLocaleString('en-IN')} {heading.toLowerCase()}
          </span>
        </CommandItem>
      )}
    </CommandGroup>
  )
}
