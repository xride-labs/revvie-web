import { afterEach, describe, expect, it } from 'vitest'

import {
  DEFAULT_SCHEME,
  SCHEMES,
  SCHEME_IDS,
  SCHEME_STORAGE_KEY,
  applyScheme,
  isSchemeId,
  readStoredScheme,
  schemeBootScript,
  schemeMode,
  writeStoredScheme,
} from './schemes'

describe('colour schemes', () => {
  afterEach(() => {
    window.localStorage.clear()
    document.documentElement.removeAttribute('data-scheme')
    document.documentElement.removeAttribute('data-mode')
  })

  it('lists the six mobile schemes, only Daylight White is light', () => {
    expect(SCHEMES.map((s) => s.id)).toEqual([...SCHEME_IDS])
    expect(SCHEMES.filter((s) => s.mode === 'light').map((s) => s.id)).toEqual([
      'arctic_white',
    ])
    expect(schemeMode('arctic_white')).toBe('light')
    expect(schemeMode('forest_green')).toBe('dark')
  })

  it('persists a valid choice and ignores junk', () => {
    expect(readStoredScheme()).toBe(DEFAULT_SCHEME)
    writeStoredScheme('midnight_blue')
    expect(readStoredScheme()).toBe('midnight_blue')
    window.localStorage.setItem(SCHEME_STORAGE_KEY, 'neon_pink')
    expect(readStoredScheme()).toBe(DEFAULT_SCHEME)
    expect(isSchemeId('neon_pink')).toBe(false)
  })

  it('applies data-scheme and data-mode to <html>', () => {
    applyScheme('arctic_white')
    expect(document.documentElement.dataset.scheme).toBe('arctic_white')
    expect(document.documentElement.dataset.mode).toBe('light')
  })

  it('boot script only reads the stored key', () => {
    const script = schemeBootScript()
    expect(script).toContain(SCHEME_STORAGE_KEY)
    expect(script).toContain('/home')
    expect(script).not.toContain('/admin')
  })
})
