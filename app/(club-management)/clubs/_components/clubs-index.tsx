'use client'

import { useState } from 'react'
import Link from 'next/link'
import { PlusIcon, SealCheckIcon } from '@phosphor-icons/react'

import {
  EmptyState,
  ErrorState,
  PageHeader,
  SearchInput,
  TableMessageRow,
  TablePagination,
  TableSkeletonRows,
  Toolbar,
} from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  useGetConsoleDiscoverClubsQuery,
  useGetConsoleMyClubsQuery,
} from '@/features/club-console/api'
import { formatNumber, joinMeta, roleLabel } from '@/features/club-console/lib'
import type { ClubListItem } from '@/features/club-console/schemas'
import { formatRelativeTime, useNow } from '@/shared/lib/relative-time'

import { ClubLogo, ClubsPage } from './club-ui'

const PAGE_SIZE = 20
const MANAGER_SLUGS = new Set(['owner', 'founder', 'admin'])

/** A club list row's quick "Manage" link: founders and admins (custom roles see it on the club page). */
function looksLikeManager(club: ClubListItem): boolean {
  if (club.role === 'FOUNDER' || club.role === 'ADMIN') return true
  const slug = club.roleDetails?.slug?.toLowerCase()
  return !!slug && MANAGER_SLUGS.has(slug)
}

/** `memberCaption` repeats the member count under the name where its column is hidden. */
function ClubNameCell({
  club,
  memberCaption,
}: {
  club: ClubListItem
  memberCaption?: boolean
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <ClubLogo name={club.name} image={club.image} />
      <div className="flex min-w-0 flex-col">
        {/* Inline, so the seal follows the last word when a long name wraps. */}
        <Link
          href={`/clubs/${club.id}`}
          className="w-fit rounded-xs type-title-sm break-words text-text-primary hover:underline hover:underline-offset-4"
        >
          {club.name}
          {club.verified && (
            <SealCheckIcon
              weight="fill"
              className="ml-1.5 inline size-4 align-text-bottom text-brand-primary"
              aria-label="Verified club"
            />
          )}
        </Link>
        <span className="type-caption text-text-secondary">
          {joinMeta(club.location, club.clubType, club.isPublic ? null : 'Private') || '—'}
        </span>
        {memberCaption && (
          <span className="type-caption tabular-nums text-text-secondary sm:hidden">
            {formatNumber(club.memberCount)}{' '}
            {club.memberCount === 1 ? 'member' : 'members'}
          </span>
        )}
      </div>
    </div>
  )
}

function MyClubs({ search }: { search: string }) {
  const [page, setPage] = useState(1)
  const [lastSearch, setLastSearch] = useState(search)
  if (search !== lastSearch) {
    setLastSearch(search)
    setPage(1)
  }
  const now = useNow()
  const { data, isLoading, isFetching, isError, error, refetch } = useGetConsoleMyClubsQuery({
    page,
    search,
  })
  const clubs = data?.items ?? []
  const total = data?.pagination.total

  if (isError) {
    return <ErrorState what="load your clubs" error={error} onRetry={refetch} retrying={isFetching} />
  }

  if (!isLoading && clubs.length === 0 && !search) {
    return (
      <EmptyState
        art="crown"
        title="You are not in a club yet"
        description="Create a club to run members, join requests, rides and events from this console."
        action={
          <Button asChild size="sm" variant="secondary">
            <Link href="/clubs/create">Create a club</Link>
          </Button>
        }
      />
    )
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <Table aria-label="Your clubs" aria-busy={isFetching}>
        <TableHeader>
          <TableRow>
            <TableHead>Club</TableHead>
            <TableHead className="hidden sm:table-cell">Your role</TableHead>
            <TableHead numeric className="hidden sm:table-cell">
              Members
            </TableHead>
            <TableHead numeric className="hidden md:table-cell">
              Groups
            </TableHead>
            <TableHead className="hidden lg:table-cell">Last activity</TableHead>
            <TableHead className="w-0">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableSkeletonRows rows={4} columns={6} />
          ) : clubs.length === 0 ? (
            <TableMessageRow colSpan={6}>
              <EmptyState bare title={`No clubs match "${search}"`} description="Try another name." />
            </TableMessageRow>
          ) : (
            clubs.map((club) => (
              <TableRow key={club.id}>
                <TableCell className="whitespace-normal">
                  <ClubNameCell club={club} memberCaption />
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  {roleLabel(club.role, club.roleDetails) ?? '—'}
                </TableCell>
                <TableCell numeric className="hidden sm:table-cell">
                  {formatNumber(club.memberCount)}
                </TableCell>
                <TableCell numeric className="hidden md:table-cell">
                  {formatNumber(club.activeGroupCount)}
                </TableCell>
                <TableCell className="hidden text-text-secondary lg:table-cell">
                  {formatRelativeTime(club.lastActivityAt, now, '—')}
                </TableCell>
                <TableCell className="text-right">
                  {looksLikeManager(club) ? (
                    <Button asChild variant="secondary" size="xs">
                      <Link href={`/clubs/${club.id}/manage`} aria-label={`Manage ${club.name}`}>
                        Manage
                      </Link>
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {(total ?? 0) > PAGE_SIZE && (
        <TablePagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          onPageChange={setPage}
          itemLabel="clubs"
          loading={isFetching}
        />
      )}
    </Card>
  )
}

function DiscoverClubs({ search }: { search: string }) {
  const [page, setPage] = useState(1)
  const [lastSearch, setLastSearch] = useState(search)
  if (search !== lastSearch) {
    setLastSearch(search)
    setPage(1)
  }
  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetConsoleDiscoverClubsQuery({ page, search })
  const clubs = data?.clubs ?? []

  if (isError) {
    return <ErrorState what="load public clubs" error={error} onRetry={refetch} retrying={isFetching} />
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <Table aria-label="Public clubs" aria-busy={isFetching}>
        <TableHeader>
          <TableRow>
            <TableHead>Club</TableHead>
            <TableHead className="hidden md:table-cell">Founded by</TableHead>
            <TableHead numeric>Members</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableSkeletonRows rows={5} columns={3} />
          ) : clubs.length === 0 ? (
            <TableMessageRow colSpan={3}>
              <EmptyState
                bare
                title={search ? `No public clubs match "${search}"` : 'No other public clubs yet'}
                description={
                  search
                    ? 'Try another name.'
                    : 'Clubs you already belong to are listed under Your clubs.'
                }
              />
            </TableMessageRow>
          ) : (
            clubs.map((club) => (
              <TableRow key={club.id}>
                <TableCell className="whitespace-normal">
                  <ClubNameCell club={club} />
                </TableCell>
                <TableCell className="hidden text-text-secondary md:table-cell">
                  {club.owner?.name ?? '—'}
                </TableCell>
                <TableCell numeric>{formatNumber(club.memberCount)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {(page > 1 || data?.hasMore) && (
        <TablePagination
          page={page}
          pageSize={PAGE_SIZE}
          hasNext={data?.hasMore}
          onPageChange={setPage}
          loading={isFetching}
        />
      )}
    </Card>
  )
}

/**
 * `/clubs`: the clubs you belong to (with your role and a Manage shortcut) and public
 * clubs to discover. Search and paging run on the server (`?search=`, `?page=`), so the
 * numbers shown are the API's own totals.
 */
export function ClubsIndex() {
  const [tab, setTab] = useState<'mine' | 'discover'>('mine')
  const [search, setSearch] = useState('')

  return (
    <ClubsPage>
      <Tabs value={tab} onValueChange={(v) => setTab(v as 'mine' | 'discover')}>
        <PageHeader
          title="Clubs"
          description="Run the clubs you manage, or find a public club to ride with."
          actions={
            <Button asChild>
              <Link href="/clubs/create">
                <PlusIcon aria-hidden className="size-[18px]" />
                Create club
              </Link>
            </Button>
          }
        >
          <TabsList variant="line" aria-label="Club lists">
            <TabsTrigger value="mine">Your clubs</TabsTrigger>
            <TabsTrigger value="discover">Discover</TabsTrigger>
          </TabsList>
        </PageHeader>

        <Toolbar
          search={
            <SearchInput
              value={search}
              onValueChange={setSearch}
              debounceMs={300}
              placeholder={tab === 'mine' ? 'Search your clubs' : 'Search public clubs'}
            />
          }
        />

        <TabsContent value="mine">
          <MyClubs search={search} />
        </TabsContent>
        <TabsContent value="discover">
          <DiscoverClubs search={search} />
        </TabsContent>
      </Tabs>
    </ClubsPage>
  )
}
