import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { AdminReportRecord } from '@/entities/admin/model'

import { ReportReviewDialog } from './report-review-dialog'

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

  it('offers the item id instead of a dead link for posts', () => {
    renderDialog(vi.fn(), {
      ...report,
      type: 'post',
      reportedItem: { id: 'p1', name: 'Rude post', type: 'post' },
    })
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText(/copy the item id/i)).toBeInTheDocument()
  })
})
