import { readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import {
  DEFAULT_SCHEME,
  SCHEMES,
  SCHEME_IDS,
  SCHEME_STORAGE_KEY,
  applyScheme,
  isSchemeId,
  isSchemedPath,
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

  it('every console page resolves as schemed, public pages do not', () => {
    const pages: string[] = []
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, e.name)
        if (e.isDirectory()) walk(full)
        else if (e.name === 'page.tsx') pages.push(full)
      }
    }
    for (const group of ['(club-management)', '(brand-management)'])
      walk(join(process.cwd(), 'app', group))
    expect(pages.length).toBeGreaterThan(20)
    for (const file of pages) {
      const route =
        '/' +
        relative(join(process.cwd(), 'app'), file)
          .split(sep)
          .slice(1, -1)
          .filter((seg) => !seg.startsWith('('))
          .map((seg) => (seg.startsWith('[') ? 'abc123' : seg))
          .join('/')
      expect(isSchemedPath(route), route).toBe(true)
    }
    for (const route of [
      '/',
      '/events',
      '/events/abc123',
      '/marketplace',
      '/admin',
      '/download',
    ]) {
      expect(isSchemedPath(route), route).toBe(false)
    }
  })

  it('boot script applies the stored scheme on pattern routes', () => {
    window.localStorage.setItem(SCHEME_STORAGE_KEY, 'arctic_white')
    window.history.pushState({}, '', '/events/abc123/manage')
    new Function(schemeBootScript())()
    expect(document.documentElement.dataset.scheme).toBe('arctic_white')
    document.documentElement.removeAttribute('data-scheme')
    window.history.pushState({}, '', '/events/abc123')
    new Function(schemeBootScript())()
    expect(document.documentElement.dataset.scheme).toBeUndefined()
    window.history.pushState({}, '', '/')
  })
})
