import { describe, expect, it } from 'vitest'

import { htmlToText, isSafeHref, sanitizeAnnouncementHtml } from './sanitize'

describe('sanitizeAnnouncementHtml', () => {
  it('keeps the formatting the editor produces', () => {
    const html = '<p>Ride on <strong>Sunday</strong></p><ul><li>Helmets</li></ul>'
    expect(sanitizeAnnouncementHtml(html)).toBe(html)
  })

  it('drops scripts, handlers and styles', () => {
    const out = sanitizeAnnouncementHtml(
      '<p onclick="steal()" style="color:red">Hi<script>alert(1)</script></p><img src=x onerror=alert(1)>',
    )
    expect(out).toBe('<p>Hi</p>')
  })

  it('unwraps unknown elements but keeps their text', () => {
    expect(sanitizeAnnouncementHtml('<div><span>Meet at 6</span></div>')).toBe('Meet at 6')
  })

  it('keeps safe links, hardened, and strips javascript: links', () => {
    expect(sanitizeAnnouncementHtml('<a href="https://revvie.in">route</a>')).toBe(
      '<a href="https://revvie.in" target="_blank" rel="noopener noreferrer nofollow">route</a>',
    )
    expect(sanitizeAnnouncementHtml('<a href="javascript:alert(1)">x</a>')).toBe('<a>x</a>')
  })
})

describe('isSafeHref', () => {
  it('allows http(s), mailto and same-site paths only', () => {
    expect(isSafeHref('https://x.in')).toBe(true)
    expect(isSafeHref('mailto:a@b.in')).toBe(true)
    expect(isSafeHref('/rides/1')).toBe(true)
    expect(isSafeHref('//evil.com')).toBe(false)
    expect(isSafeHref('data:text/html,hi')).toBe(false)
  })
})

describe('htmlToText', () => {
  it('flattens HTML for plain rendering', () => {
    expect(htmlToText('<p>One &amp; two</p><p>Three</p>')).toBe('One & two\nThree')
  })
})
