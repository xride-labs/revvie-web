'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ChatCircleIcon,
  FlagIcon,
  HeartIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import { ConfirmDialog, RowActions, type RowAction } from '@/components/patterns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { toast } from '@/components/ui/sonner'
import type { Post } from '@/entities/post/model'
import {
  useDeletePostMutation,
  useLikePostMutation,
  useUnlikePostMutation,
} from '@/features/feed/api'
import { htmlToText, sanitizeAnnouncementHtml } from '@/features/feed/sanitize'
import { formatRelativeTime } from '@/features/notifications/present'
import { ReportDialog } from '@/features/reports/components/report-dialog'
import { cn } from '@/lib/utils'
import { initials } from '@/shared/lib/initials'

import { PostComments } from './post-comments'

const TYPE_LABEL: Partial<Record<Post['type'], string>> = {
  ride: 'Ride',
  listing: 'Marketplace',
  'club-activity': 'Club activity',
}

function formatExpiry(expiresAt: string): string | null {
  const ms = new Date(expiresAt).getTime() - Date.now()
  if (Number.isNaN(ms) || ms <= 0) return null
  const hours = Math.floor(ms / 3_600_000)
  if (hours < 1) return 'Disappears soon'
  if (hours < 24) return `Disappears in ${hours} h`
  const days = Math.floor(hours / 24)
  return `Disappears in ${days} ${days === 1 ? 'day' : 'days'}`
}

export interface PostCardProps {
  post: Post
  /** Signed-in user id: decides delete vs report. */
  viewerId: string | null
  /** Platform staff may remove other people's comments (backend isStaff). */
  viewerIsStaff: boolean
}

export function PostCard({ post, viewerId, viewerIsStaff }: PostCardProps) {
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [likePost, { isLoading: liking }] = useLikePostMutation()
  const [unlikePost, { isLoading: unliking }] = useUnlikePostMutation()
  const [deletePost, { isLoading: deleting }] = useDeletePostMutation()

  const isOwn = !!viewerId && post.author.id === viewerId
  const authorName = post.author.name || post.author.username || 'Rider'
  const profileHref = `/profile/${encodeURIComponent(post.author.id)}`
  const expiry = post.expiresAt ? formatExpiry(post.expiresAt) : null
  const typeLabel = TYPE_LABEL[post.type]
  const commentsId = `post-${post.id}-comments`

  const isHtml = post.isAnnouncement && post.content.trimStart().startsWith('<')
  const safeHtml = useMemo(
    () => (isHtml ? sanitizeAnnouncementHtml(post.content) : null),
    [isHtml, post.content],
  )

  const toggleLike = async () => {
    try {
      await (post.isLiked ? unlikePost(post.id) : likePost(post.id)).unwrap()
    } catch {
      toast.error(post.isLiked ? "Couldn't remove your like." : "Couldn't like the post.", {
        description: 'Check your connection and try again.',
      })
    }
  }

  const handleDelete = async () => {
    try {
      await deletePost(post.id).unwrap()
      setConfirmDelete(false)
      toast.success('Post deleted')
    } catch {
      toast.error("Couldn't delete the post. Try again.")
    }
  }

  const actions: RowAction[] = isOwn
    ? [{ label: 'Delete post', icon: TrashIcon, destructive: true, onSelect: () => setConfirmDelete(true) }]
    : [{ label: 'Report post', icon: FlagIcon, onSelect: () => setReportOpen(true) }]

  return (
    <Card padding="none" className="overflow-hidden" aria-labelledby={`post-${post.id}-author`}>
      <article className="flex flex-col gap-3 p-4">
        {(post.isAnnouncement || post.isPinned) && (
          <p className="type-eyebrow">
            {[post.isAnnouncement && 'Club announcement', post.isPinned && 'Pinned']
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}

        <header className="flex items-start gap-3">
          <Link
            href={profileHref}
            className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            tabIndex={-1}
            aria-hidden
          >
            <Avatar className="size-10">
              {post.author.avatar && <AvatarImage src={post.author.avatar} alt="" />}
              <AvatarFallback>{initials(authorName)}</AvatarFallback>
            </Avatar>
          </Link>
          <div className="min-w-0 flex-1">
            <Link
              id={`post-${post.id}-author`}
              href={profileHref}
              className="type-title-sm text-text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              {authorName}
            </Link>
            <p className="type-caption text-text-muted">
              {post.author.username && <span>@{post.author.username} · </span>}
              <time dateTime={post.createdAt} title={new Date(post.createdAt).toLocaleString('en-IN')}>
                {formatRelativeTime(post.createdAt)}
              </time>
              {typeLabel && <span> · {typeLabel}</span>}
              {expiry && <span> · {expiry}</span>}
            </p>
          </div>
          <RowActions actions={actions} label={`Actions for the post by ${authorName}`} />
        </header>

        {isHtml && safeHtml !== null ? (
          <div
            className="type-body max-w-none break-words text-text-primary [&_a]:text-brand-primary-text [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-border-light [&_blockquote]:pl-3 [&_li]:ml-5 [&_ol]:list-decimal [&_p+p]:mt-2 [&_ul]:list-disc"
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />
        ) : (
          <p className="type-body whitespace-pre-wrap break-words text-text-primary">
            {isHtml ? htmlToText(post.content) : post.content}
          </p>
        )}

        {post.images.length > 0 && (
          <div
            className={cn(
              'grid gap-1.5 overflow-hidden rounded-lg',
              post.images.length === 1 ? 'grid-cols-1' : 'grid-cols-2',
            )}
          >
            {post.images.slice(0, 4).map((src, i) => (
              <img
                key={src + i}
                src={src}
                alt={`Photo ${i + 1} from ${authorName}`}
                loading="lazy"
                decoding="async"
                className={cn(
                  'w-full bg-elevated object-cover',
                  post.images.length === 1 ? 'max-h-[28rem]' : 'aspect-square',
                )}
              />
            ))}
          </div>
        )}

        <footer className="-mx-2 -mb-2 flex items-center gap-1 border-t border-hairline pt-2">
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              'gap-1.5 px-3',
              post.isLiked ? 'text-brand-primary-text' : 'text-text-secondary',
            )}
            onClick={toggleLike}
            disabled={liking || unliking}
            aria-pressed={post.isLiked}
            aria-label={`${post.isLiked ? 'Unlike' : 'Like'} post, ${post.likesCount} ${post.likesCount === 1 ? 'like' : 'likes'}`}
          >
            <HeartIcon size={18} weight={post.isLiked ? 'fill' : 'regular'} aria-hidden />
            <span className="tabular-nums">{post.likesCount}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={cn('gap-1.5 px-3', commentsOpen ? 'text-text-primary' : 'text-text-secondary')}
            onClick={() => setCommentsOpen((o) => !o)}
            aria-expanded={commentsOpen}
            aria-controls={commentsId}
            aria-label={`${commentsOpen ? 'Hide' : 'Show'} comments, ${post.commentsCount}`}
          >
            <ChatCircleIcon size={18} weight={commentsOpen ? 'fill' : 'regular'} aria-hidden />
            <span className="tabular-nums">{post.commentsCount}</span>
          </Button>
        </footer>
      </article>

      {commentsOpen && (
        <div id={commentsId} className="border-t border-hairline px-4 py-3">
          <PostComments postId={post.id} viewerId={viewerId} viewerIsStaff={viewerIsStaff} />
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        destructive
        title="Delete this post?"
        description="It disappears from every feed, with its likes and comments. This can't be undone."
        confirmLabel="Delete post"
        loading={deleting}
        onConfirm={handleDelete}
      />
      {!isOwn && (
        <ReportDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          targetType="post"
          targetId={post.id}
          subject={`post by ${authorName}`}
        />
      )}
    </Card>
  )
}
