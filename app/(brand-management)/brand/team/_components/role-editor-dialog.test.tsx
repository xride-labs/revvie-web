import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { RoleEditorDialog } from './role-editor-dialog'

const update = vi.hoisted(() => vi.fn())
vi.mock('@/features/business/api', () => ({
  useGetBusinessRolePermissionsQuery: () => ({ data: [], isLoading: false, isError: false }),
  useCreateBusinessRoleMutation: () => [vi.fn(), { isLoading: false }],
  useUpdateBusinessRoleMutation: () => [update, { isLoading: false }],
}))
vi.mock('@/components/brand/notify', () => ({
  toastFailure: vi.fn(),
  toastSuccess: vi.fn(),
}))

describe('editing a team role', () => {
  it('sends an emptied description, so it is cleared and not kept', async () => {
    update.mockReturnValue({ unwrap: () => Promise.resolve({}) })
    const role = {
      id: 'r1',
      name: 'Desk',
      description: 'Answers riders',
      permissions: [{ code: 'business:manage_members' }],
    }
    render(<RoleEditorDialog open onOpenChange={vi.fn()} businessId="b1" role={role as never} />)
    fireEvent.change(screen.getByLabelText(/description/i), { target: { value: ' ' } })
    fireEvent.click(screen.getByRole('button', { name: /save role/i }))
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith({
        businessId: 'b1',
        roleId: 'r1',
        data: { name: 'Desk', description: '', permissionCodes: ['business:manage_members'] },
      }),
    )
  })
})
