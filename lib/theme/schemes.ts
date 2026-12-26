/**
 * Colour schemes (01 §1.3-1.4). The values live in app/globals.css under [data-scheme=...];
 * this module only knows the ids, labels and where the user's choice is stored.
 *
 * Scope (owner decision 1 + 05 §2): the user's scheme applies inside the signed-in club
 * console and brand portal only. Marketing, auth and admin pages stay on `default`.
 * The choice is stored in this browser's localStorage and does NOT sync with the mobile
 * app (mobile keeps its scheme in SecureStore on the device).
 */

export const SCHEME_IDS = [
  'default',
  'arctic_white',
  'midnight_blue',
  'forest_green',
  'sunset_orange',
  'electric_purple',
] as const

export type SchemeId = (typeof SCHEME_IDS)[number]
export type SchemeMode = 'dark' | 'light'

export interface SchemeOption {
  id: SchemeId
  /** Same names the mobile app shows. */
  label: string
  mode: SchemeMode
  /** Raw swatch values for the picker preview only (canvas, surface, accent fill). */
  swatch: { canvas: string; surface: string; accent: string }
}

export const SCHEMES: readonly SchemeOption[] = [
  {
    id: 'default',
    label: 'Revvie Cockpit',
    mode: 'dark',
    swatch: { canvas: '#0D0D0F', surface: '#161619', accent: '#E01222' },
  },
  {
    id: 'arctic_white',
    label: 'Daylight White',
    mode: 'light',
    swatch: { canvas: '#F5F6F8', surface: '#FFFFFF', accent: '#E01222' },
  },
  {
    id: 'midnight_blue',
    label: 'Midnight Blue',
    mode: 'dark',
    swatch: { canvas: '#0B0E14', surface: '#131722', accent: '#3472D8' },
  },
  {
    id: 'forest_green',
    label: 'Forest Trail',
    mode: 'dark',
    swatch: { canvas: '#0B0F0C', surface: '#131A15', accent: '#22C55E' },
  },
  {
    id: 'sunset_orange',
    label: 'Canyon Amber',
    mode: 'dark',
    swatch: { canvas: '#0F0C0A', surface: '#181310', accent: '#F97316' },
  },
  {
    id: 'electric_purple',
    label: 'Apex Violet',
    mode: 'dark',
    swatch: { canvas: '#0D0B12', surface: '#15121D', accent: '#9B4EE3' },
  },
] as const

export const DEFAULT_SCHEME: SchemeId = 'default'
export const SCHEME_STORAGE_KEY = 'revvie.web.scheme'
/** Fired on window when the scheme changes in this tab (storage events cover other tabs). */
export const SCHEME_CHANGE_EVENT = 'revvie:scheme-change'

/**
 * Route prefixes where the user's scheme applies (club console + brand portal). Read by the
 * no-flash head script (with SCHEMED_ROUTE_PATTERNS); every page under the (club-management)
 * and (brand-management) groups must match, see schemes.test.ts.
 */
export const SCHEMED_ROUTE_PREFIXES = [
  '/home',
  '/clubs',
  '/rides',
  '/expenses',
  '/profile',
  '/business',
  '/events/create',
  '/events/my-tickets',
  '/events/hosting',
  '/marketplace/create',
  '/brand',
  '/notifications',
  '/settings',
  // Revvie AI workspace (console users only; app/chat/_components/chat-access-gate.tsx).
  '/chat',
] as const

/**
 * Console routes that sit beside public routes under the same prefix (the public event page is
 * /events/[id], the organiser's edit/manage pages are /events/[id]/edit|manage). Regex sources,
 * so the boot script can embed them as strings.
 */
export const SCHEMED_ROUTE_PATTERNS = ['^/events/[^/]+/(edit|manage)(/|$)'] as const

/** True when the user's colour scheme applies to this pathname (console routes only). */
export function isSchemedPath(pathname: string): boolean {
  return (
    SCHEMED_ROUTE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
    SCHEMED_ROUTE_PATTERNS.some((re) => new RegExp(re).test(pathname))
  )
}

export function isSchemeId(value: unknown): value is SchemeId {
  return typeof value === 'string' && (SCHEME_IDS as readonly string[]).includes(value)
}

export function schemeMode(id: SchemeId): SchemeMode {
  return id === 'arctic_white' ? 'light' : 'dark'
}

export function readStoredScheme(): SchemeId {
  if (typeof window === 'undefined') return DEFAULT_SCHEME
  try {
    const raw = window.localStorage.getItem(SCHEME_STORAGE_KEY)
    return isSchemeId(raw) ? raw : DEFAULT_SCHEME
  } catch {
    return DEFAULT_SCHEME
  }
}

export function writeStoredScheme(id: SchemeId): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SCHEME_STORAGE_KEY, id)
  } catch {
    // Storage can be unavailable (private mode, quota). The scheme still applies for this page.
  }
  window.dispatchEvent(new CustomEvent(SCHEME_CHANGE_EVENT, { detail: id }))
}

/** Sets data-scheme + data-mode on an element (defaults to <html>). */
export function applyScheme(id: SchemeId, el?: HTMLElement): void {
  if (typeof document === 'undefined') return
  const target = el ?? document.documentElement
  target.dataset.scheme = id
  target.dataset.mode = schemeMode(id)
}

/**
 * Inline script for <head>: applies the stored scheme before first paint on schemed routes,
 * so a light-scheme user does not see a dark flash. Kept dependency-free and tiny.
 */
export function schemeBootScript(): string {
  const prefixes = JSON.stringify(SCHEMED_ROUTE_PREFIXES)
  const patterns = JSON.stringify(SCHEMED_ROUTE_PATTERNS)
  const ids = JSON.stringify(SCHEME_IDS)
  return `(function(){try{var p=location.pathname,s=${prefixes},r=${patterns},ok=false;for(var i=0;i<s.length;i++){if(p===s[i]||p.indexOf(s[i]+'/')===0){ok=true;break}}for(var j=0;!ok&&j<r.length;j++){if(new RegExp(r[j]).test(p))ok=true}if(!ok)return;var v=localStorage.getItem(${JSON.stringify(SCHEME_STORAGE_KEY)});if(${ids}.indexOf(v)<0)return;var d=document.documentElement;d.setAttribute('data-scheme',v);d.setAttribute('data-mode',v==='arctic_white'?'light':'dark')}catch(e){}})()`
}
