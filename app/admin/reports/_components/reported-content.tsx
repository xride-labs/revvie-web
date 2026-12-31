'use client'

import { useState } from 'react'
import Link from 'next/link'
import { TrashIcon } from '@phosphor-icons/react'

import { useConsumerHref } from '@/components/admin/admin-viewer'
import { ConfirmDialog, describeError } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import {
  useDeleteCommentMutation,
  useDeletePostMutation,
  useGetPostQuery,
} from '@/features/feed/api'

export type RemovableKind = 'post' | 'comment'

interface Props {
  kind: RemovableKind
  id: string
  onRemoved: () => void
}

/**
 * A reported post or comment, which has no page of its own, with the button that takes it
 * down (`DELETE /posts/:id` and `/posts/:id/comments/:commentId`, both open to staff).
 */
export function ReportedContent(props: Props) {
  return props.kind === 'post' ? (
    <ReportedPost {...props} />
  ) : (
    <ReportedComment {...props} />
  )
}

function ReportedPost({ id, onRemoved }: Props) {
  const toConsumer = useConsumerHref()
  const post = useGetPostQuery(id)
  const [remove, { isLoading, isSuccess }] = useDeletePostMutation()

  if (isSuccess) return <Removed kind="post" />
  if (post.isLoading) return <SkeletonText lines={3} />
  if (post.isError || !post.data) {
    const gone = (post.error as { status?: unknown } | undefined)?.status === 404
    return gone ? (
      <p className="type-body-dense text-text-secondary">
        This post has already been removed.
      </p>
    ) : (
      <div className="flex flex-wrap items-center gap-3">
        <p role="alert" className="type-body-dense text-text-secondary">
          Couldn’t load the post.
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => void post.refetch()}
          loading={post.isFetching}
        >
          Try again
        </Button>
      </div>
    )
  }

  const { author, content, images } = post.data
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-elevated p-3">
      <Link
        href={toConsumer(`/admin/users?user=${encodeURIComponent(author.id)}`)}
        className="inline-flex min-h-11 w-fit items-center font-display text-sm font-semibold text-brand-primary-text underline-offset-4 hover:underline"
      >
        Posted by {author.name || 'a rider'}
      </Link>
      {content && (
        <p className="max-h-48 overflow-y-auto break-words whitespace-pre-line type-body-dense text-text-primary">
          {content}
        </p>
      )}
      {!!images?.length && (
        <ul className="flex flex-wrap gap-2">
          {images.map((url, i) => (
            <li key={i}>
              <img
                src={url}
                alt={`Post photo ${i + 1}`}
                className="size-24 rounded-sm object-cover"
              />
            </li>
          ))}
        </ul>
      )}
      <RemoveButton
        label="Remove post"
        title="Remove this post?"
        description="It disappears for everyone, with its likes and comments. This can’t be undone."
        loading={isLoading}
        onConfirm={async () => {
          await remove(id).unwrap()
          onRemoved()
        }}
      />
    </div>
  )
}

function ReportedComment({ id, onRemoved }: Props) {
  const [remove, { isLoading, isSuccess }] = useDeleteCommentMutation()
  // A comment can't be looked up, so "not found" on removal is how we learn it is gone
  // (its author or its post took it away first).
  const [gone, setGone] = useState(false)

  if (gone) {
    return (
      <p role="status" className="type-body-dense text-text-secondary">
        This comment has already been removed.
      </p>
    )
  }
  if (isSuccess) return <Removed kind="comment" />
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-dense text-text-secondary">
        The comment’s text can’t be shown here.
      </p>
      <RemoveButton
        label="Remove comment"
        title="Remove this comment?"
        description="It disappears for everyone. This can’t be undone."
        loading={isLoading}
        onConfirm={async () => {
          try {
            await remove(id).unwrap()
          } catch (err) {
            if ((err as { status?: unknown }).status !== 404) throw err
            setGone(true)
          }
          onRemoved()
        }}
      />
    </div>
  )
}

function Removed({ kind }: { kind: RemovableKind }) {
  return (
    <p role="status" className="type-body-dense text-text-primary">
      The {kind} was removed. Save the review to close the report.
    </p>
  )
}

function RemoveButton({
  label,
  title,
  description,
  loading,
  onConfirm,
}: {
  label: string
  title: string
  description: string
  loading: boolean
  onConfirm: () => Promise<void>
}) {
  const [open, setOpen] = useState(false)

  const confirm = async () => {
    try {
      await onConfirm()
      setOpen(false)
    } catch (err) {
      toast.error(`Couldn’t ${label.toLowerCase().replace(' ', ' the ')}`, {
        description: describeError(err).message,
      })
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        className="self-start"
        onClick={() => setOpen(true)}
      >
        <TrashIcon size={18} aria-hidden />
        {label}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        destructive
        title={title}
        description={description}
        confirmLabel={label}
        loading={loading}
        onConfirm={confirm}
      />
    </>
  )
}
