import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AdminLayout } from '@/components/admin/admin-layout'
import type { AdminViewer } from '@/components/admin/admin-viewer'

const nav = vi.hoisted(() => ({ pathname: '/admin' }))
const ai = vi.hoisted(() => ({ session: undefined as unknown }))

vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}))
vi.mock('@/lib/auth-client', () => ({ signOut: vi.fn(async () => undefined) }))
vi.mock('@/features/admin/api/platform', () => ({
  useGetAiAdminSessionQuery: () => ({ data: ai.session }),
}))
vi.mock('@/features/admin/api/search', () => ({
  useAdminGlobalSearchQuery: () => ({ data: undefined, isFetching: false }),
}))

const viewer = (roles: string[]): AdminViewer => ({
  id: 'me',
  name: 'Asha Admin',
  email: 'asha@example.com',
  image: null,
  roles,
})

function renderShell(roles: string[]) {
  return render(
    <AdminLayout viewer={viewer(roles)}>
      <p>page body</p>
    </AdminLayout>,
  )
}

describe('admin shell', () => {
  beforeEach(() => {
    nav.pathname = '/admin'
    ai.session = undefined
  })

  it('shows every section including Roles to super admins', () => {
    renderShell(['ADMIN'])
    const sidebar = screen.getAllByRole('navigation', { name: 'Admin console' })[0]
    for (const label of ['Dashboard', 'Users', 'Team', 'Roles', 'Settings', 'Monitoring']) {
      expect(within(sidebar).getByRole('link', { name: label })).toBeTruthy()
    }
    expect(screen.getByText('page body')).toBeTruthy()
  })

  it('hides super-admin sections from co-admins', () => {
    renderShell(['CO_ADMIN'])
    const sidebar = screen.getAllByRole('navigation', { name: 'Admin console' })[0]
    expect(within(sidebar).getByRole('link', { name: 'Users' })).toBeTruthy()
    for (const label of ['Roles', 'Settings', 'Monitoring', 'Background jobs', 'Branding']) {
      expect(within(sidebar).queryByRole('link', { name: label })).toBeNull()
    }
  })

  it('replaces a super-admin page with a notice for co-admins', () => {
    nav.pathname = '/admin/roles'
    renderShell(['CO_ADMIN'])
    expect(screen.queryByText('page body')).toBeNull()
    expect(screen.getByRole('heading', { name: /roles is for super admins/i })).toBeTruthy()
  })

  it('has a real search entry point and no fake bell or counts', () => {
    renderShell(['ADMIN'])
    expect(screen.getByRole('button', { name: /search users, clubs and rides/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /notifications/i })).toBeNull()
  })

  it('links the AI console only when the backend accepts the AI admin session', () => {
    const { unmount } = renderShell(['ADMIN'])
    expect(screen.queryByRole('link', { name: /ai console/i })).toBeNull()
    unmount()

    ai.session = { user: { email: 'asha@example.com', name: 'Asha', role: 'super_admin' } }
    renderShell(['ADMIN'])
    const link = screen.getAllByRole('link', { name: /ai console/i })[0]
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('href')).toMatch(/^https:\/\//)
  })
})
