'use client'

import { useState } from 'react'
import Link from 'next/link'
import { TrashIcon } from '@phosphor-icons/react'

import { ConfirmDialog, ErrorState } from '@/components/patterns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { FieldMessage } from '@/components/ui/form-field'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import { Textarea } from '@/components/ui/textarea'
import {
  useCreatePostCommentMutation,
  useDeletePostCommentMutation,
  useGetPostCommentsQuery,
} from '@/features/comments/api'
import {
  COMMENT_MAX_LENGTH,
  commentInputSchema,
  type PostComment,
} from '@/features/comments/schemas'
import { useAppDispatch } from '@/core/store/hooks'
import { bumpPostCommentCount } from '@/features/feed/cache'
import { formatRelativeTime } from '@/features/notifications/present'
import { initials } from '@/shared/lib/initials'

interface PostCommentsProps {
  postId: string
  viewerId: string | null
  viewerIsStaff: boolean
}

/** Inline thread under a post: composer first, then comments newest first, 20 per page. */
export function PostComments({ postId, viewerId, viewerIsStaff }: PostCommentsProps) {
  const [pages, setPages] = useState(1)

  return (
    <div className="flex flex-col gap-3">
      {/* Offset paging: after a new comment, collapse to page 1 so no comment shows twice. */}
      <CommentComposer postId={postId} onPosted={() => setPages(1)} />
      <ol aria-label="Comments" className="flex flex-col">
        {Array.from({ length: pages }, (_, i) => (
          <CommentPage
            key={i}
            postId={postId}
            page={i + 1}
            isLast={i + 1 === pages}
            onLoadMore={() => setPages((p) => p + 1)}
            viewerId={viewerId}
            viewerIsStaff={viewerIsStaff}
          />
        ))}
      </ol>
    </div>
  )
}

function CommentPage({
  postId,
  page,
  isLast,
  onLoadMore,
  viewerId,
  viewerIsStaff,
}: {
  postId: string
  page: number
  isLast: boolean
  onLoadMore: () => void
  viewerId: string | null
  viewerIsStaff: boolean
}) {
  const { data, error, isLoading, isFetching, refetch } = useGetPostCommentsQuery({
    postId,
    page,
  })

  if (isLoading) {
    return (
      <li aria-busy="true" className="flex gap-2.5 py-2">
        <Skeleton className="size-8 rounded-full" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-3 w-24 rounded-xs" />
          <Skeleton className="h-3.5 w-3/4 rounded-xs" />
        </div>
      </li>
    )
  }

  if (error) {
    return (
      <li>
        <ErrorState
          variant="inline"
          what="load comments"
          error={error}
          onRetry={refetch}
          retrying={isFetching}
        />
      </li>
    )
  }

  const comments = data?.comments ?? []
  if (page === 1 && comments.length === 0) {
    return <li className="py-1 type-body-dense text-text-muted">No comments yet.</li>
  }

  return (
    <>
      {comments.map((c) => (
        <CommentRow
          key={c.id}
          postId={postId}
          comment={c}
          canDelete={!!viewerId && (c.author.id === viewerId || viewerIsStaff)}
        />
      ))}
      {isLast && data?.hasMore && (
        <li className="pt-1">
          <Button variant="ghost" size="xs" onClick={onLoadMore}>
            Show older comments
          </Button>
        </li>
      )}
    </>
  )
}

function CommentRow({
  postId,
  comment,
  canDelete,
}: {
  postId: string
  comment: PostComment
  canDelete: boolean
}) {
  const [confirm, setConfirm] = useState(false)
  const dispatch = useAppDispatch()
  const [remove, { isLoading }] = useDeletePostCommentMutation()
  const name = comment.author.name || comment.author.username || 'Rider'

  const handleDelete = async () => {
    try {
      await remove({ postId, commentId: comment.id }).unwrap()
      dispatch(bumpPostCommentCount(postId, -1))
      setConfirm(false)
      toast.success('Comment deleted')
    } catch {
      toast.error("Couldn't delete the comment. Try again.")
    }
  }

  return (
    <li className="flex gap-2.5 py-2">
      <Avatar className="size-8 shrink-0">
        {comment.author.avatar && <AvatarImage src={comment.author.avatar} alt="" />}
        <AvatarFallback className="text-xs">{initials(name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="type-caption text-text-muted">
          <Link
            href={`/profile/${encodeURIComponent(comment.author.id)}`}
            className="font-display text-[13px] font-semibold text-text-primary hover:underline focus-visible:outline-2 focus-visible:outline-brand-primary"
          >
            {name}
          </Link>
          <span aria-hidden> · </span>
          <time dateTime={comment.createdAt}>{formatRelativeTime(comment.createdAt)}</time>
        </p>
        <p className="type-body-dense whitespace-pre-wrap break-words text-text-primary">
          {comment.content}
        </p>
      </div>
      {canDelete && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="shrink-0 text-text-muted hover:text-error-text"
          aria-label={`Delete comment by ${name}`}
          onClick={() => setConfirm(true)}
        >
          <TrashIcon size={16} aria-hidden />
        </Button>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        destructive
        title="Delete this comment?"
        description="It's removed for everyone. This can't be undone."
        confirmLabel="Delete comment"
        loading={isLoading}
        onConfirm={handleDelete}
      />
    </li>
  )
}

function CommentComposer({ postId, onPosted }: { postId: string; onPosted: () => void }) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const dispatch = useAppDispatch()
  const [create, { isLoading }] = useCreatePostCommentMutation()
  const inputId = `comment-${postId}`

  const submit = async () => {
    const parsed = commentInputSchema.safeParse(text)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check your comment')
      return
    }
    try {
      await create({ postId, content: parsed.data }).unwrap()
      dispatch(bumpPostCommentCount(postId, 1))
      setText('')
      setError(null)
      onPosted()
    } catch (err) {
      const message = (err as { message?: string })?.message
      setError(message ? `Couldn't post: ${message}` : "Couldn't post your comment. Try again.")
    }
  }

  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <label htmlFor={inputId} className="sr-only">
        Write a comment
      </label>
      <div className="flex items-end gap-2">
        <Textarea
          id={inputId}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (error) setError(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault()
              void submit()
            }
          }}
          rows={1}
          maxLength={COMMENT_MAX_LENGTH}
          placeholder="Write a comment"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className="min-h-12 resize-y"
        />
        <Button type="submit" size="sm" variant="secondary" loading={isLoading}>
          Comment
        </Button>
      </div>
      {error && (
        <FieldMessage id={`${inputId}-error`} error>
          {error}
        </FieldMessage>
      )}
    </form>
  )
}
