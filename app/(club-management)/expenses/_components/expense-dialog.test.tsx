import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ExpenseDialog } from './expense-dialog'

const create = vi.hoisted(() => vi.fn())

vi.mock('@/features/expenses/api', () => ({
  useCreateExpenseMutation: () => [create, { isLoading: false }],
  useUpdateExpenseMutation: () => [vi.fn(), { isLoading: false }],
}))
vi.mock('@/lib/use-auth', () => ({ useAuth: () => ({ user: { id: 'me' } }) }))
vi.mock('./split-editor', () => ({ SplitEditor: () => null }))

describe('ExpenseDialog', () => {
  it('refuses a date in the future and drops the message once the date changes', () => {
    render(<ExpenseDialog state={{ mode: 'create' }} onOpenChange={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/amount/i), { target: { value: '99' } })
    fireEvent.change(screen.getByLabelText(/^date/i), { target: { value: '2999-01-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log expense' }))

    expect(screen.getByText('Pick today or an earlier date.')).toBeTruthy()
    expect(create).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(/^date/i), { target: { value: '2020-01-01' } })
    expect(screen.queryByText('Pick today or an earlier date.')).toBeNull()
  })
})
