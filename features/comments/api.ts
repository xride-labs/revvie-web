import { commentsApi } from '@/core/store/api/services'

import { commentPageSchema, commentSchema, type CommentPage, type PostComment } from './schemas'

const commentsPath = (postId: string) => `/posts/${encodeURIComponent(postId)}/comments`

/**
 * Post comments (G-R5). `/posts/:id/comments` and `/feed/:id/comments` are the same router; this
 * module standardises on `/posts`. Features may not import each other, so the feed's
 * `commentsCount` is adjusted by the caller (app layer) with `bumpPostCommentCount` from
 * features/feed/cache after a create/delete succeeds.
 */
export const commentsApiSlice = commentsApi.injectEndpoints({
  endpoints: (build) => ({
    getPostComments: build.query<CommentPage, { postId: string; page?: number }>({
      query: ({ postId, page = 1 }) => ({
        url: commentsPath(postId),
        params: { page },
      }),
      transformResponse: (raw: unknown) => commentPageSchema.parse(raw),
      providesTags: (_r, _e, { postId }) => [{ type: 'CommentList', id: postId }],
    }),

    createPostComment: build.mutation<PostComment, { postId: string; content: string }>({
      query: ({ postId, content }) => ({
        url: commentsPath(postId),
        method: 'POST',
        body: { content },
      }),
      transformResponse: (raw: unknown) => commentSchema.parse(raw),
      invalidatesTags: (_r, _e, { postId }) => [{ type: 'CommentList', id: postId }],
    }),

    deletePostComment: build.mutation<void, { postId: string; commentId: string }>({
      query: ({ postId, commentId }) => ({
        url: `${commentsPath(postId)}/${encodeURIComponent(commentId)}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { postId }) => [{ type: 'CommentList', id: postId }],
    }),
  }),
})

export const {
  useGetPostCommentsQuery,
  useCreatePostCommentMutation,
  useDeletePostCommentMutation,
} = commentsApiSlice
