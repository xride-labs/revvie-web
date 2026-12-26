/**
 * Deep links into the Revvie Android app (mobile `app.json`: scheme `revvie`, package
 * `com.revvie.app`). Short links `revvie://<segment>/<value>` are handled by the app's
 * `app/[short]/[value].tsx` (c, i, m, u, r, l); `business/<id>` opens the business screen.
 */

export const APP_SCHEME = 'revvie'
export const APP_PACKAGE = 'com.revvie.app'

export type ShareKind =
  'ride' | 'listing' | 'club' | 'invite' | 'profile' | 'list' | 'business'

export const SHARE_SEGMENT: Record<ShareKind, string> = {
  ride: 'r',
  listing: 'm',
  club: 'c',
  invite: 'i',
  profile: 'u',
  list: 'l',
  business: 'business',
}

/** Query flag set on the Android fallback URL: the intent came back, so the app is missing. */
export const NOT_INSTALLED_PARAM = 'app'
export const NOT_INSTALLED_VALUE = 'missing'

/** Path inside the app, e.g. "r/abc123" (value URI-encoded). */
export function appPath(kind: ShareKind, id: string): string {
  return `${SHARE_SEGMENT[kind]}/${encodeURIComponent(id)}`
}

/** `revvie://r/abc123`, for browsers that handle custom schemes directly. */
export function appSchemeUrl(kind: ShareKind, id: string): string {
  return `${APP_SCHEME}://${appPath(kind, id)}`
}

/**
 * Chrome/Samsung Internet intent URL: opens the app when installed; otherwise the browser
 * loads `fallbackUrl` (no dialog). The fallback is this same share page with the
 * not-installed flag, so the person lands back on the preview with the APK offer.
 */
export function androidIntentUrl(
  kind: ShareKind,
  id: string,
  fallbackUrl: string,
): string {
  return (
    `intent://${appPath(kind, id)}#Intent;scheme=${APP_SCHEME};package=${APP_PACKAGE};` +
    `S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`
  )
}

/** The current page URL with the not-installed flag set (and the hash dropped). */
export function notInstalledFallbackUrl(href: string): string {
  const url = new URL(href)
  url.hash = ''
  url.searchParams.set(NOT_INSTALLED_PARAM, NOT_INSTALLED_VALUE)
  return url.toString()
}

export function cameBackNotInstalled(search: string): boolean {
  return new URLSearchParams(search).get(NOT_INSTALLED_PARAM) === NOT_INSTALLED_VALUE
}

export type Device = 'android' | 'ios' | 'desktop'

export function detectDevice(userAgent: string, maxTouchPoints = 0): Device {
  if (/android/i.test(userAgent)) return 'android'
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'ios'
  // iPadOS 13+ reports a Mac user agent; touch support gives it away.
  if (/macintosh/i.test(userAgent) && maxTouchPoints > 1) return 'ios'
  return 'desktop'
}
