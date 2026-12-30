import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { ProfileForm } from './profile-form'

const update = vi.hoisted(() => vi.fn())
vi.mock('@/features/business/api', () => ({
  useUpdateBusinessMutation: () => [update, { isLoading: false }],
}))
vi.mock('./location-search', () => ({ LocationSearch: () => null }))
vi.mock('@/components/brand/notify', () => ({
  toastFailure: vi.fn(),
  toastSuccess: vi.fn(),
}))

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})

const business = {
  id: 'b1',
  displayName: 'Torque Garage',
  categories: ['MECHANIC'],
  verification: 'PENDING',
  legalName: 'Torque Garage LLP',
  gstin: '27ABCDE1234F1Z5',
} as never

describe('seller details in settings', () => {
  it('shows what is saved and sends edits, leaving the rest optional', async () => {
    update.mockReturnValue({ unwrap: () => Promise.resolve({}) })
    render(<ProfileForm business={business} />)
    expect(screen.getByLabelText(/legal name/i)).toHaveValue('Torque Garage LLP')
    fireEvent.change(screen.getByLabelText(/grievance contact/i), {
      target: { value: ' Asha ' },
    })
    fireEvent.click(screen.getByRole('button', { name: /save profile/i }))
    await waitFor(() => expect(update).toHaveBeenCalled())
    expect(update.mock.calls[0][0].data).toMatchObject({
      legalName: 'Torque Garage LLP',
      gstin: '27ABCDE1234F1Z5',
      grievanceContact: 'Asha',
      registeredAddress: null,
      udyamNumber: null,
    })
  })

  it('rejects a GSTIN of the wrong length', () => {
    update.mockClear()
    render(<ProfileForm business={business} />)
    fireEvent.change(screen.getByLabelText(/^gstin/i), { target: { value: '27ABC' } })
    fireEvent.click(screen.getByRole('button', { name: /save profile/i }))
    expect(screen.getByRole('alert')).toHaveTextContent(/15-character GSTIN/i)
    expect(update).not.toHaveBeenCalled()
  })

  it('jumps to the mistake nearest the top of the form first', () => {
    render(<ProfileForm business={business} />)
    fireEvent.change(screen.getByLabelText(/business name/i), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText(/^gstin/i), { target: { value: '27ABC' } })
    fireEvent.click(screen.getByRole('button', { name: /save profile/i }))
    expect(screen.getByLabelText(/business name/i)).toHaveFocus()
  })
})
