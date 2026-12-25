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

/** Mirrors `createCommentSchema` (1..1000 chars). */
export const commentInputSchema = z
  .string()
  .trim()
  .min(1, 'Write something first')
  .max(1000, 'Comments can be up to 1,000 characters')

export type PostComment = z.infer<typeof commentSchema>
export type CommentPage = z.infer<typeof commentPageSchema>
