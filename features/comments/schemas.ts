import { z } from 'zod'

/** Comment as returned by `GET/POST /posts/:id/comments` (FeedController). */
export const commentSchema = z.object({
  id: z.string(),
  content: z.string(),
  author: z.object({
    id: z.string(),
    name: z.string().nullable().default(null),
    username: z.string().nullable().default(null),
    avatar: z.string().nullable().default(null),
  }),
  createdAt: z.string(),
})

/** Page size is fixed at 20 by the backend; newest first. */
export const commentPageSchema = z.object({
  comments: z.array(commentSchema),
  hasMore: z.boolean().default(false),
})

/**
 * The limit the comment route enforces: `createCommentSchema` declared inside the backend's
 * `feed.routes.ts`, not the same-named (1000) one in `validators/schemas.ts`.
 */
export const COMMENT_MAX_LENGTH = 500

export const commentInputSchema = z
  .string()
  .trim()
  .min(1, 'Write something first')
  .max(COMMENT_MAX_LENGTH, `Comments can be up to ${COMMENT_MAX_LENGTH} characters`)

export type PostComment = z.infer<typeof commentSchema>
export type CommentPage = z.infer<typeof commentPageSchema>
