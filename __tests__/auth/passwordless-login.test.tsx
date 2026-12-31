import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import LoginPage from '@/app/(auth)/login/page'
import { AdminLoginView } from '@/app/admin/_components/admin-login-view'

const replace = vi.fn()
const refreshSession = vi.hoisted(() => vi.fn())
const session = vi.hoisted(() => ({ data: null as { user: { id: string } } | null }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('@/features/user/api', () => ({
  useLazyGetMyProfileQuery: () => [vi.fn()],
}))
vi.mock('@/hooks/use-auth-error-toast', () => ({ useAuthErrorToast: () => undefined }))
vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  }),
}))
vi.mock('@/lib/auth-client', () => ({
  signIn: { social: vi.fn() },
  refreshSession,
  useSession: () => session,
  resolveAuthCallbackURL: (path: string) => path,
  getAuthErrorMessage: (code: string) => `oauth:${code}`,
}))
vi.mock('@/lib/server/auth', () => ({
  sendEmailOtp: vi.fn(),
  signInWithEmailOtp: vi.fn(),
}))
// next/image needs the Next runtime; the hero photo is decorative.
vi.mock('@/components/patterns/photo', () => ({
  PhotoBackdrop: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('web sign-in', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    replace.mockReset()
    fetchMock.mockReset()
    refreshSession.mockReset()
    session.data = null
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sends someone who is already signed in straight on to where they were going', () => {
    window.history.replaceState(null, '', '/login?next=%2Frides%2Fcreate')
    session.data = { user: { id: 'u1' } }
    render(<LoginPage />)

    expect(replace).toHaveBeenCalledWith('/continue?next=%2Frides%2Fcreate')
    window.history.replaceState(null, '', '/login')
  })

  it('does not render password mode, signup, or reset links', () => {
    const { container } = render(<LoginPage />)

    expect(screen.getByRole('button', { name: /send code/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /google/i })).toBeTruthy()
    expect(screen.queryByText(/password/i)).toBeNull()
    expect(screen.queryByText(/sign up/i)).toBeNull()
    expect(container.querySelector('input[type="password"]')).toBeNull()
    for (const path of [
      '/signup',
      '/brand-register',
      '/forgot-password',
      '/reset-password',
    ]) {
      expect(container.querySelector(`a[href="${path}"]`)).toBeNull()
    }
  })

  it('speaks to console users and points riders at the app and the invite list', () => {
    const { container } = render(<LoginPage />)

    expect(
      screen.getAllByText(/club managers, brand owners and the Revvie team/i).length,
    ).toBeGreaterThan(0)
    expect(container.querySelector('a[href="/download"]')).toBeTruthy()
    expect(container.querySelector('a[href="/launch/interest"]')).toBeTruthy()
    // No stale claims from the old portal copy.
    expect(screen.queryByText(/leaderboards/i)).toBeNull()
  })

  it('shows the backend disposable-email error inline under the email field', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(400, {
        code: 'DISPOSABLE_EMAIL',
        message:
          'Please use a permanent email address. Disposable or temporary email addresses are not allowed.',
      }),
    )
    render(<LoginPage />)

    const input = screen.getByLabelText('Email')
    fireEvent.change(input, { target: { value: 'rider@mailinator.com' } })
    fireEvent.click(screen.getByRole('button', { name: /send code/i }))

    expect(await screen.findByText(/use a permanent email address/i)).toBeTruthy()
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/email-otp/send-verification-otp'),
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('shows the unreachable-email error inline', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(400, {
        code: 'EMAIL_UNREACHABLE',
        message: "That email address doesn't look reachable. Check for typos.",
      }),
    )
    render(<LoginPage />)

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'rider@gmial.con' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send code/i }))

    expect(await screen.findByText(/doesn't look reachable/i)).toBeTruthy()
  })

  it('catches an obviously malformed email without calling the backend', async () => {
    render(<LoginPage />)
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'not-an-email' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send code/i }))

    expect(await screen.findByText(/enter a valid email address/i)).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('verifies the code and hands off to /continue', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
    render(<LoginPage />)

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'captain@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send code/i }))

    const code = await screen.findByLabelText('Sign-in code')
    fireEvent.change(code, { target: { value: '123 456' } })

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/continue'))
    // The console reads the session store, which a plain fetch does not update on its own.
    expect(refreshSession).toHaveBeenCalledOnce()
    const verifyCall = fetchMock.mock.calls[1]
    expect(verifyCall[0]).toContain('/api/auth/sign-in/email-otp')
    expect(JSON.parse(verifyCall[1].body)).toEqual({
      email: 'captain@example.com',
      otp: '123456',
    })
  })

  it('shows a wrong code inline and stays on the code step', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(
        jsonResponse(400, { code: 'INVALID_OTP', message: 'Invalid OTP' }),
      )
    render(<LoginPage />)

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'captain@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send code/i }))
    fireEvent.change(await screen.findByLabelText('Sign-in code'), {
      target: { value: '000000' },
    })

    expect(await screen.findByText(/that code isn't right/i)).toBeTruthy()
    expect(screen.getByLabelText('Sign-in code')).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
  })

  it('offers only Google or an email code to administrators', () => {
    const { container } = render(<AdminLoginView />)

    expect(screen.getByRole('button', { name: /continue with google/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /send code/i })).toBeTruthy()
    expect(screen.queryByText(/password/i)).toBeNull()
    expect(container.querySelector('input[type="password"]')).toBeNull()
  })

  it('tells the session store when an administrator signs in with a code', async () => {
    render(<AdminLoginView />)

    fireEvent.change(screen.getByLabelText('Work email'), {
      target: { value: 'admin@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send code/i }))
    await screen.findByLabelText('Digit 1 of 6')
    for (let i = 1; i <= 6; i++) {
      fireEvent.change(screen.getByLabelText(`Digit ${i} of 6`), { target: { value: String(i) } })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    // The club console and brand portal read the store, and would otherwise send them to /login.
    await waitFor(() => expect(refreshSession).toHaveBeenCalledOnce())
  })
})
