import type { ChatBlock, ChatImage } from '../chat-types'
import { asText, isHttps, isRecord } from './values'

const MAX_BLOCKS = 12

/**
 * Server blocks (and blocks restored from localStorage) are untrusted input, so they are checked
 * here once instead of in every renderer. Malformed blocks are dropped; unknown types that carry
 * readable text become a `note`, so a newer backend never silently loses content. Never throws.
 * Mirrors mobile `src/components/ai/blocks/normalize.ts`.
 */
export function normalizeBlocks(input: unknown): ChatBlock[] {
  if (!Array.isArray(input)) return []
  const out: ChatBlock[] = []
  for (const raw of input.slice(0, MAX_BLOCKS)) {
    try {
      const b = normalizeBlock(raw)
      if (b) out.push(b)
    } catch {
      // drop the one bad block, keep the rest
    }
  }
  return out
}

function image(raw: unknown): ChatImage | null {
  if (!isRecord(raw) || !isHttps(raw.thumb)) return null
  return {
    url: isHttps(raw.url) ? raw.url : raw.thumb,
    thumb: raw.thumb,
    title: asText(raw.title, 120),
    license: typeof raw.license === 'string' ? raw.license : null,
    author: typeof raw.author === 'string' ? raw.author : null,
    page: isHttps(raw.page) ? raw.page : '',
  }
}

export function normalizeBlock(raw: unknown): ChatBlock | null {
  if (!isRecord(raw) || typeof raw.type !== 'string') return null
  switch (raw.type) {
    case 'choices': {
      const options = (Array.isArray(raw.options) ? raw.options : [])
        .filter(
          (o): o is { label: string; value: string } =>
            isRecord(o) && typeof o.label === 'string' && typeof o.value === 'string',
        )
        .slice(0, 8)
        .map((o) => ({ label: asText(o.label, 80), value: asText(o.value, 300) }))
      return options.length
        ? { type: 'choices', question: asText(raw.question, 200), multi: !!raw.multi, options }
        : null
    }
    case 'bike_card': {
      const c = raw.card
      if (!isRecord(c) || typeof c.title !== 'string') return null
      const highlights = (Array.isArray(c.highlights) ? c.highlights : [])
        .filter(
          (h): h is { label: string; value: string } =>
            isRecord(h) && typeof h.label === 'string' && typeof h.value === 'string',
        )
        .slice(0, 12)
      return {
        type: 'bike_card',
        card: {
          title: asText(c.title, 120),
          year: typeof c.year === 'number' ? c.year : null,
          model_id: typeof c.model_id === 'number' ? c.model_id : 0,
          highlights,
          image: image(c.image),
        },
      }
    }
    case 'images': {
      const images = (Array.isArray(raw.images) ? raw.images : [])
        .map(image)
        .filter((i): i is ChatImage => i !== null)
        .slice(0, 8)
      return images.length ? { type: 'images', images } : null
    }
    case 'sources': {
      const sources = (Array.isArray(raw.sources) ? raw.sources : [])
        .filter((s): s is { title: unknown; url: string } => isRecord(s) && isHttps(s.url))
        .map((s) => ({ title: asText(s.title, 120) || s.url, url: s.url }))
        .slice(0, 8)
      return sources.length ? { type: 'sources', sources } : null
    }
    case 'a2ui': {
      const fallback = typeof raw.fallback === 'string' ? raw.fallback.slice(0, 4000) : undefined
      if (typeof raw.surfaceId !== 'string' || !Array.isArray(raw.messages))
        return fallback?.trim() ? { type: 'note', text: fallback } : null
      return {
        type: 'a2ui',
        surfaceId: raw.surfaceId,
        messages: raw.messages.slice(0, 20),
        ...(fallback !== undefined ? { fallback } : {}),
      }
    }
    case 'action':
      if (typeof raw.actionId !== 'string' || typeof raw.summary !== 'string') return null
      return {
        type: 'action',
        actionId: raw.actionId,
        summary: asText(raw.summary, 600),
        targetLabel: typeof raw.targetLabel === 'string' ? raw.targetLabel : null,
        destructive: !!raw.destructive,
        expiresAt: typeof raw.expiresAt === 'string' ? raw.expiresAt : new Date(0).toISOString(),
      }
    case 'note':
      return typeof raw.text === 'string' && raw.text.trim()
        ? { type: 'note', text: raw.text.slice(0, 2000) }
        : null
    default: {
      // Unknown type from a newer backend: keep whatever readable text it carried.
      const text = [raw.fallback, raw.text, raw.summary, raw.title].find(
        (t): t is string => typeof t === 'string' && t.trim().length > 0,
      )
      return text ? { type: 'note', text: text.slice(0, 2000) } : null
    }
  }
}

/** Plain text for a block: its error fallback and screen-reader summary. Never throws. */
export function blockFallbackText(block: ChatBlock): string {
  try {
    switch (block.type) {
      case 'a2ui':
        return asText(block.fallback, 4000)
      case 'note':
        return asText(block.text, 2000)
      case 'action':
        return asText(block.summary, 400)
      case 'choices':
        return [block.question, ...block.options.map((o) => `- ${o.label}`)]
          .filter(Boolean)
          .join('\n')
      case 'bike_card':
        return [
          block.card.title,
          ...block.card.highlights.map((h) => `${h.label}: ${h.value}`),
        ].join('\n')
      case 'images':
        return block.images.map((i) => i.title).filter(Boolean).join(', ')
      case 'sources':
        return block.sources.map((s) => `${s.title} ${s.url}`).join('\n')
      default:
        return ''
    }
  } catch {
    return ''
  }
}
