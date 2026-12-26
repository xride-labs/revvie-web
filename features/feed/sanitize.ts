/**
 * Announcements are written in the TipTap editor (components/ui/rich-text-editor: StarterKit +
 * Link) and stored as HTML. Other people's HTML must never reach `dangerouslySetInnerHTML`
 * as-is, so this keeps only the tags that editor can produce, drops every attribute except a
 * safe `href`, and forces links to open in a new tab without an opener.
 *
 * Browser-only (DOMParser). Callers on the server get `null` and should render plain text.
 */
const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  's',
  'u',
  'code',
  'pre',
  'blockquote',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'hr',
  'a',
])

/** Elements whose content is dropped entirely, not unwrapped. */
const DROP_WITH_CONTENT = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'template',
  'noscript',
  'svg',
  'math',
  'form',
  'textarea',
  'select',
])

export function isSafeHref(href: string): boolean {
  const value = href.trim()
  if (value.startsWith('/') && !value.startsWith('//')) return true
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:'
  } catch {
    return false
  }
}

function cleanNode(node: Node, doc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) return doc.createTextNode(node.textContent ?? '')
  if (node.nodeType !== Node.ELEMENT_NODE) return null

  const el = node as Element
  const tag = el.tagName.toLowerCase()
  if (DROP_WITH_CONTENT.has(tag)) return null

  const children = Array.from(el.childNodes)
    .map((child) => cleanNode(child, doc))
    .filter((c): c is Node => c !== null)

  if (!ALLOWED_TAGS.has(tag)) {
    // Unknown wrapper (div, span, img...): keep its text, lose the element.
    const fragment = doc.createDocumentFragment()
    children.forEach((c) => fragment.appendChild(c))
    return fragment
  }

  const out = doc.createElement(tag)
  if (tag === 'a') {
    const href = el.getAttribute('href')
    if (href && isSafeHref(href)) {
      out.setAttribute('href', href.trim())
      out.setAttribute('target', '_blank')
      out.setAttribute('rel', 'noopener noreferrer nofollow')
    }
  }
  children.forEach((c) => out.appendChild(c))
  return out
}

export function sanitizeAnnouncementHtml(html: string): string | null {
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') return null
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  const container = doc.createElement('div')
  Array.from(doc.body.childNodes).forEach((child) => {
    const clean = cleanNode(child, doc)
    if (clean) container.appendChild(clean)
  })
  return container.innerHTML
}

/** Plain-text fallback for HTML content (server render, previews). */
export function htmlToText(html: string): string {
  return html
    .replace(/<(br|\/p|\/li|\/h[1-3])\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
