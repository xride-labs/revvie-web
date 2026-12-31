/**
 * On the admin host (admin.*) proxy.ts rewrites every path into /admin, so a root-relative
 * link from the admin console to a consumer page (/clubs/<id>, /home, /brand/dashboard)
 * would land on /admin/clubs/<id> and 404. Those links are built on the consumer origin
 * instead. The session cookie lives on the shared parent domain, so it carries over.
 *
 * On the consumer host the origin is '' and links stay root-relative.
 */

/** Consumer origin for the current request, or '' when the request is not on the admin host. */
export function consumerOriginFromHeaders(h: Pick<Headers, 'get'>): string {
  if (h.get('x-tenant-type') !== 'PLATFORM') return ''
  const host = (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0]!.trim()
  if (!/^admin\./i.test(host)) return ''
  const consumerHost = host.replace(/^admin\./i, '')
  const forwardedProto = h.get('x-forwarded-proto')?.split(',')[0]?.trim()
  const proto =
    forwardedProto === 'http' || forwardedProto === 'https'
      ? forwardedProto
      : /^localhost(:|$)/i.test(consumerHost)
        ? 'http'
        : 'https'
  return `${proto}://${consumerHost}`
}

/**
 * A consumer route as an href that works from the admin console on either host. Console paths
 * (/admin...) stay where they are: the admin host serves them itself.
 */
export function consumerHref(origin: string, path: string): string {
  if (!origin || !path.startsWith('/') || path.startsWith('//')) return path
  if (/^\/admin(?=[/?#]|$)/.test(path)) return path
  return `${origin}${path}`
}
