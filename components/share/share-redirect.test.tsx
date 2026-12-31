import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ShareRedirect } from './share-redirect'

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0'

const open = (userAgent: string) => {
  vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(userAgent)
  render(
    <ShareRedirect kind="club" id="c1" eyebrow="Club" title="A club" manifest={null} />,
  )
}

const inviteLinks = () =>
  screen
    .getAllByRole('link')
    .filter((link) => link.getAttribute('href') === '/launch/interest')

describe('ShareRedirect', () => {
  afterEach(() => vi.restoreAllMocks())

  it('offers the invite once when it is already the main button', () => {
    open(IPHONE)

    expect(inviteLinks().map((link) => link.textContent)).toEqual(['Request an invite'])
  })

  it('keeps the footnote link where no button asks for an invite', () => {
    open(WINDOWS)

    expect(inviteLinks().map((link) => link.textContent)).toEqual(['Request one'])
  })
})
