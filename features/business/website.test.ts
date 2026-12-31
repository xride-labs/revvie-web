import { afterEach, describe, expect, it, vi } from 'vitest'

import { isHttpLink, isWebsite } from './website'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('web addresses in brand forms', () => {
  it('takes a website with or without https://', () => {
    expect(isWebsite('yourbrand.in')).toBe(true)
    expect(isWebsite('https://yourbrand.in/shop')).toBe(true)
    expect(isWebsite('not a site')).toBe(false)
  })

  it('wants the whole link where the server stores it as typed', () => {
    expect(isHttpLink('https://yourbrand.in/sale')).toBe(true)
    expect(isHttpLink('yourbrand.in')).toBe(false)
    expect(isHttpLink('ftp://yourbrand.in')).toBe(false)
  })

  it('refuses a space in the host where the browser encodes it', () => {
    // Chrome and Edge hand back %20 here; Node throws, so the browser is stood in for.
    vi.stubGlobal(
      'URL',
      class {
        protocol = 'https:'
        hostname = 'not%20a%20url'
      },
    )
    expect(isHttpLink('https://not a url')).toBe(false)
  })
})
