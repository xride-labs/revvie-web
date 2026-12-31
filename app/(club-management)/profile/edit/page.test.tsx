import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import EditProfilePage from './page'

const api = vi.hoisted(() => ({ update: vi.fn(), user: {} as Record<string, unknown> }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock('@/core/store/hooks', () => ({ useAppDispatch: () => vi.fn() }))
vi.mock('@/features/user/api', () => ({
  useGetMyProfileQuery: () => ({ data: { user: api.user }, isLoading: false }),
  useUpdateProfileMutation: () => [api.update, { isLoading: false }],
  userApiSlice: { util: { invalidateTags: () => ({ type: 'noop' }) } },
}))
vi.mock('@/features/media/api', () => ({
  useUploadProfileImageMutation: () => [vi.fn(), { isLoading: false }],
  useUploadProfileCoverMutation: () => [vi.fn(), { isLoading: false }],
}))

const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
const typeUsername = (value: string) =>
  fireEvent.change(screen.getByLabelText('Username'), { target: { value } })

describe('edit profile: username', () => {
  beforeEach(() => {
    api.update.mockReset()
    api.update.mockReturnValue({ unwrap: () => Promise.resolve({}) })
    // Saved before the rule existed: it does not fit it.
    api.user = {
      id: 'u1',
      name: 'Mike Wilson',
      username: 'Mike W',
      email: 'mike@example.com',
      bio: '',
      location: '',
    }
  })

  it('saves the other fields and leaves an untouched old username alone', async () => {
    render(<EditProfilePage />)
    fireEvent.change(screen.getByLabelText(/^Bio/), { target: { value: 'Weekend rider' } })
    save()
    await waitFor(() => expect(api.update).toHaveBeenCalledTimes(1))
    expect(api.update.mock.calls[0][0]).toEqual({
      name: 'Mike Wilson',
      bio: 'Weekend rider',
      location: '',
    })
  })

  it('refuses an edited username the app would reject, and an empty one', () => {
    render(<EditProfilePage />)
    typeUsername('bad name !!')
    save()
    expect(screen.getByText(/lowercase letters, numbers and underscores only/)).toBeTruthy()
    typeUsername('')
    save()
    expect(screen.getByText('Username is required')).toBeTruthy()
    expect(api.update).not.toHaveBeenCalled()
  })

  it('sends an edited username that fits', async () => {
    render(<EditProfilePage />)
    typeUsername('mike_w ')
    save()
    await waitFor(() => expect(api.update).toHaveBeenCalledTimes(1))
    expect(api.update.mock.calls[0][0]).toMatchObject({ username: 'mike_w' })
  })
})
