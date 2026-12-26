import type { Post } from '@/entities/post/model'

import { feedApiSlice } from './api'
import type { FeedParams } from './schemas'

type PatchResult = { undo: () => void }

/**
 * Applies `recipe` to `postId` in every cached feed page (pages are cached per `page` arg).
 * Used for optimistic likes and comment counts. Returns the patches so callers can undo.
 */
export function patchPostInFeedCaches(
  dispatch: (action: unknown) => unknown,
  getState: () => unknown,
  postId: string,
  recipe: (post: Post) => void,
): PatchResult[] {
  return feedApiSlice.util
    .selectInvalidatedBy(getState() as never, [{ type: 'Feed', id: 'GLOBAL' }])
    .filter((entry) => entry.endpointName === 'getFeed')
    .map(
      (entry) =>
        dispatch(
          feedApiSlice.util.updateQueryData(
            'getFeed',
            entry.originalArgs as Partial<FeedParams> | void,
            (draft) => {
              const post = draft.posts.find((p) => p.id === postId)
              if (post) recipe(post)
            },
          ),
        ) as PatchResult,
    )
}

/**
 * Thunk: adjust a post's comment count in every cached feed page after a comment is created
 * (+1) or deleted (-1). Lives here because features may not import each other; the comments UI
 * (app layer) dispatches it.
 */
export function bumpPostCommentCount(postId: string, delta: number) {
  return (dispatch: (action: unknown) => unknown, getState: () => unknown) =>
    patchPostInFeedCaches(dispatch, getState, postId, (post) => {
      post.commentsCount = Math.max(0, post.commentsCount + delta)
    })
}
