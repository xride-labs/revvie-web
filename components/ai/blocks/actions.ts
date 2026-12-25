import { isHttps, isRecord } from './values'

/** What a rendered surface asks the host to do. The host decides how (send, navigate, open). */
export type SurfaceAction =
  | {
      kind: 'event'
      name: string
      userMessage?: string
      context: Record<string, unknown>
      required?: string[]
    }
  | { kind: 'openUrl'; url: string }

export const NAV_TARGETS = ['ride', 'club', 'event', 'listing', 'bike', 'profile'] as const
export type NavTarget = (typeof NAV_TARGETS)[number]

const ID = /^[\w-]{1,64}$/

/** Reads an A2UI Button/Entity action. Anything unrecognised or unsafe yields null. */
export function parseAction(raw: unknown): SurfaceAction | null {
  if (!isRecord(raw)) return null
  const event = raw.event
  if (isRecord(event)) {
    const name = typeof event.name === 'string' ? event.name : 'action'
    const context = isRecord(event.context) ? event.context : {}
    if (name === 'navigate') {
      const { target, id } = context
      if (!NAV_TARGETS.includes(target as NavTarget) || typeof id !== 'string' || !ID.test(id))
        return null
    }
    return {
      kind: 'event',
      name,
      userMessage: typeof event.userMessage === 'string' ? event.userMessage : undefined,
      context,
      required: Array.isArray(event.required)
        ? event.required.filter((k): k is string => typeof k === 'string')
        : undefined,
    }
  }
  const fn = raw.functionCall
  if (isRecord(fn) && fn.call === 'openUrl' && isRecord(fn.args) && isHttps(fn.args.url))
    return { kind: 'openUrl', url: fn.args.url }
  return null
}

/**
 * Web route for a record the agent referenced, or null when the web has no page for it (the
 * garage is mobile-only) or the id is malformed. A null route means the control is not offered.
 */
export function routeFor(target: unknown, id: unknown): string | null {
  if (!NAV_TARGETS.includes(target as NavTarget) || typeof id !== 'string' || !ID.test(id))
    return null
  switch (target as NavTarget) {
    case 'ride':
      return `/rides/${id}`
    case 'club':
      return `/clubs/${id}`
    case 'event':
      return `/events/${id}`
    case 'listing':
      return `/marketplace/${id}`
    case 'profile':
      return `/profile/${id}`
    case 'bike':
      return null
  }
}

/** Route for a navigate action, or null if the action is anything else / has no web page. */
export function navigateRoute(action: SurfaceAction | null): string | null {
  if (!action || action.kind !== 'event' || action.name !== 'navigate') return null
  return routeFor(action.context.target, action.context.id)
}

/**
 * Buttons that change the conversation are live only on the newest message; navigation and
 * links always work.
 */
export const needsLiveSurface = (a: SurfaceAction) => a.kind === 'event' && a.name !== 'navigate'
