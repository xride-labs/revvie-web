import { describe, expect, it } from 'vitest'

import {
  androidIntentUrl,
  appPath,
  appSchemeUrl,
  cameBackNotInstalled,
  detectDevice,
  notInstalledFallbackUrl,
} from './deep-link'

describe('deep links', () => {
  it('maps kinds to the app short-link segments', () => {
    expect(appPath('ride', 'r1')).toBe('r/r1')
    expect(appPath('listing', 'm1')).toBe('m/m1')
    expect(appPath('club', 'c1')).toBe('c/c1')
    expect(appPath('invite', 'sarah')).toBe('i/sarah')
    expect(appPath('profile', 'u1')).toBe('u/u1')
    expect(appPath('list', 'abc')).toBe('l/abc')
    expect(appPath('business', 'b1')).toBe('business/b1')
    expect(appSchemeUrl('ride', 'r1')).toBe('revvie://r/r1')
  })

  it('encodes ids so they cannot break out of the path', () => {
    expect(appPath('invite', 'a/b#c')).toBe('i/a%2Fb%23c')
  })

  it('builds a Chrome intent URL with package and encoded fallback', () => {
    const url = androidIntentUrl(
      'ride',
      'r1',
      'https://revvie.xride-labs.in/r/r1?app=missing',
    )
    expect(url).toBe(
      'intent://r/r1#Intent;scheme=revvie;package=com.revvie.app;' +
        'S.browser_fallback_url=https%3A%2F%2Frevvie.xride-labs.in%2Fr%2Fr1%3Fapp%3Dmissing;end',
    )
  })

  it('round-trips the not-installed flag', () => {
    const fallback = notInstalledFallbackUrl('https://revvie.xride-labs.in/c/c1?ref=wa#x')
    expect(fallback).toBe('https://revvie.xride-labs.in/c/c1?ref=wa&app=missing')
    expect(cameBackNotInstalled(new URL(fallback).search)).toBe(true)
    expect(cameBackNotInstalled('?ref=wa')).toBe(false)
  })

  it('detects the device', () => {
    expect(detectDevice('Mozilla/5.0 (Linux; Android 14; Pixel 8)')).toBe('android')
    expect(detectDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe(
      'ios',
    )
    expect(detectDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ios')
    expect(detectDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(
      'desktop',
    )
    expect(detectDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('desktop')
  })
})
