import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { AdminReportRecord } from '@/entities/admin/model'

import { ReportReviewDialog } from './report-review-dialog'

const removePost = vi.hoisted(() => vi.fn())
const removeComment = vi.hoisted(() => vi.fn())
vi.mock('@/features/feed/api', () => ({
  useGetPostQuery: () => ({
    data: {
      id: 'p1',
      content: 'Rude post',
      images: [],
      author: { id: 'u7', name: 'Vik' },
    },
    isLoading: false,
    isError: false,
  }),
  useDeletePostMutation: () => [removePost, { isLoading: false, isSuccess: false }],
  useDeleteCommentMutation: () => [removeComment, { isLoading: false, isSuccess: false }],
}))

const report: AdminReportRecord = {
  id: 'rep_1',
  type: 'listing',
  title: 'Fake helmet listing',
  description: 'Photos are copied from a shop.',
  reportedItem: { id: 'lst_9', name: 'Reported listing', type: 'listing' },
  reporter: { id: 'u1', name: 'Asha' },
  status: 'pending',
  priority: 'high',
  createdAt: '2026-12-20T10:00:00.000Z',
}

function renderDialog(onSubmit = vi.fn(), r: AdminReportRecord = report) {
  render(
    <ReportReviewDialog
      report={r}
      open
      onOpenChange={() => {}}
      saving={false}
      onSubmit={onSubmit}
    />,
  )
  return onSubmit
}

describe('ReportReviewDialog', () => {
  it('shows the priority and links to the reported listing', () => {
    renderDialog()
    expect(screen.getByText('High priority')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /open listing/i })).toHaveAttribute(
      'href',
      '/marketplace/lst_9',
    )
  })

  it('sends the resolution note with the status', () => {
    const onSubmit = renderDialog()
    const save = screen.getByRole('button', { name: 'Save review' })
    expect(save).toBeDisabled()
    fireEvent.change(screen.getByLabelText(/resolution note/i), {
      target: { value: '  Listing hidden, seller warned.  ' },
    })
    fireEvent.click(save)
    expect(onSubmit).toHaveBeenCalledWith({
      status: 'pending',
      resolution: 'Listing hidden, seller warned.',
    })
  })

  it('shows a reported post with its author and removes it after a confirm', async () => {
    removePost.mockReturnValue({ unwrap: () => Promise.resolve() })
    const onSubmit = renderDialog(vi.fn(), {
      ...report,
      type: 'post',
      reportedItem: { id: 'p1', name: 'Rude post', type: 'post' },
    })
    expect(screen.getByRole('link', { name: 'Posted by Vik' })).toHaveAttribute(
      'href',
      '/admin/users?user=u7',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Remove post' }))
    expect(removePost).not.toHaveBeenCalled()
    const confirm = screen.getAllByRole('button', { name: 'Remove post' }).at(-1)!
    fireEvent.click(confirm)
    expect(removePost).toHaveBeenCalledWith('p1')

    await waitFor(() =>
      expect(screen.getByLabelText(/resolution note/i)).toHaveValue('Post removed.'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save review' }))
    expect(onSubmit).toHaveBeenCalledWith({
      status: 'resolved',
      resolution: 'Post removed.',
    })
  })

  it('treats a comment that is already gone as removed', async () => {
    removeComment.mockReturnValue({ unwrap: () => Promise.reject({ status: 404 }) })
    renderDialog(vi.fn(), {
      ...report,
      type: 'comment',
      reportedItem: { id: 'c1', name: 'Reported comment', type: 'comment' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Remove comment' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove comment' }).at(-1)!)
    expect(removeComment).toHaveBeenCalledWith('c1')
    expect(await screen.findByText('This comment has already been removed.')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByLabelText(/resolution note/i)).toHaveValue('Comment removed.'),
    )
  })

  it('says a message cannot be opened from here', () => {
    renderDialog(vi.fn(), {
      ...report,
      type: 'message',
      reportedItem: { id: 'm1', name: 'Reported message', type: 'message' },
    })
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText(/can’t be opened or removed/i)).toBeInTheDocument()
  })
})
