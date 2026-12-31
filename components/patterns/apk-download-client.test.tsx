import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { NoConsoleAccess } from './no-console-access'

describe('the Android download on the no-access screen', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('loads behind a skeleton and never asks a signed-in rider for an invite', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))

    render(<NoConsoleAccess account="rider@example.com" />)

    expect(
      screen.getByRole('status', { name: 'Checking for the Android download' }),
    ).toBeTruthy()
    expect(screen.queryByText(/download is not available/i)).toBeNull()
    expect(await screen.findByText(/download is not available/i)).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Request an invite' })).toBeNull()
  })
})
