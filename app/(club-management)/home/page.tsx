'use client'

import { useState } from 'react'
import { PlusIcon } from '@phosphor-icons/react'

import { EmptyState, ErrorState, PageHeader } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'
import { useClubContext } from '@/contexts/club-context'
import { ADMIN_ROLES } from '@/core/auth/roles'
import { useClubManage } from '@/core/auth/use-can'
import { useGetFeedQuery } from '@/features/feed/api'
import { hasAnyRole, useAuth } from '@/lib/use-auth'

import { NewPostDialog } from './_components/new-post-dialog'
import { PostCard } from './_components/post-card'

const PAGE_SIZE = 20

/**
 * Club console home: the signed-in manager's feed. The backend feed is GLOBAL to the user (own
 * posts + riders they follow; `clubId` is not a supported filter, see features/feed), so it is
 * labelled as such and never titled with the active club's name.
 */
export default function HomePage() {
  const [composerOpen, setComposerOpen] = useState(false)
  const [pages, setPages] = useState(1)
  const { club: activeClub } = useClubContext()
  const canAnnounce = useClubManage()
  const { user } = useAuth()
  const viewerIsStaff = hasAnyRole(user, ...ADMIN_ROLES)

  const announceClub =
    canAnnounce && activeClub ? { id: activeClub.id, name: activeClub.name } : null

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 md:px-6">
      <PageHeader
        title="Feed"
        description="Posts from you and the riders you follow, newest first."
        actions={
          <Button onClick={() => setComposerOpen(true)}>
            <PlusIcon size={18} weight="bold" aria-hidden />
            New post
          </Button>
        }
      />

      <section aria-label="Feed" className="flex flex-col gap-4">
        {Array.from({ length: pages }, (_, i) => (
          <FeedPage
            key={i}
            page={i + 1}
            isLast={i + 1 === pages}
            onLoadMore={() => setPages((p) => p + 1)}
            onCompose={() => setComposerOpen(true)}
            viewerId={user?.id ?? null}
            viewerIsStaff={viewerIsStaff}
          />
        ))}
      </section>

      <NewPostDialog
        open={composerOpen}
        onOpenChange={(o) => {
          setComposerOpen(o)
          // A new post lands on page 1; collapse so offset paging can't show it twice.
          if (!o) setPages(1)
        }}
        announceClub={announceClub}
      />
    </div>
  )
}

function FeedPage({
  page,
  isLast,
  onLoadMore,
  onCompose,
  viewerId,
  viewerIsStaff,
}: {
  page: number
  isLast: boolean
  onLoadMore: () => void
  onCompose: () => void
  viewerId: string | null
  viewerIsStaff: boolean
}) {
  const { data, error, isLoading, isFetching, refetch } = useGetFeedQuery({
    page,
    limit: PAGE_SIZE,
  })

  if (isLoading) return <FeedSkeleton count={page === 1 ? 3 : 1} />

  if (error) {
    return (
      <ErrorState
        what={page === 1 ? 'load the feed' : 'load more posts'}
        error={error}
        onRetry={refetch}
        retrying={isFetching}
      />
    )
  }

  const posts = data?.posts ?? []

  if (page === 1 && posts.length === 0) {
    return (
      <EmptyState
        art="megaphone"
        title="Your feed is empty"
        description="Your own posts and posts from riders you follow show up here. Share an update with your riders to start it."
        action={
          <Button size="sm" className="min-w-[140px] rounded-full" onClick={onCompose}>
            Write a post
          </Button>
        }
      />
    )
  }

  return (
    <>
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          viewerId={viewerId}
          viewerIsStaff={viewerIsStaff}
        />
      ))}
      {isLast &&
        (data?.hasMore ? (
          <div className="flex justify-center pt-2">
            <Button variant="secondary" onClick={onLoadMore}>
              Load more posts
            </Button>
          </div>
        ) : (
          page > 1 || posts.length > 3 ? (
            <p className="pt-2 text-center type-caption text-text-muted">
              You&apos;re all caught up.
            </p>
          ) : null
        ))}
    </>
  )
}

function FeedSkeleton({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Card key={i} aria-busy="true" aria-label="Loading posts">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-32 rounded-[8px]" />
              <Skeleton className="h-3 w-24 rounded-xs" />
            </div>
          </div>
          <SkeletonText lines={3} />
          <Skeleton className="h-9 w-32 rounded-sm" />
        </Card>
      ))}
    </>
  )
}
