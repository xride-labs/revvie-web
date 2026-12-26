'use client'

import * as React from 'react'

import { cn } from '@/lib/utils'

interface Heading {
  id: string
  text: string
}

/**
 * "On this page" index for long legal documents. Reads the h2s of the article once mounted
 * (progressive enhancement: the document reads fine without it) and marks the section in view
 * with aria-current. Hidden below `lg`, where the page is a single column.
 */
export function OnThisPage() {
  const [headings, setHeadings] = React.useState<Heading[]>([])
  const [active, setActive] = React.useState<string | null>(null)

  React.useEffect(() => {
    const article = document.querySelector('[data-legal-article]')
    if (!article) return
    const nodes = Array.from(article.querySelectorAll<HTMLHeadingElement>('h2[id]'))
    // Reading the DOM after mount is the point of this component; there is no external store.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHeadings(nodes.map((n) => ({ id: n.id, text: n.textContent?.trim() ?? n.id })))

    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      { rootMargin: '-96px 0px -65% 0px' },
    )
    nodes.forEach((n) => observer.observe(n))
    return () => observer.disconnect()
  }, [])

  if (headings.length < 3) return <div aria-hidden className="hidden lg:block" />

  return (
    <nav
      aria-label="On this page"
      className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100dvh-8rem)] lg:self-start lg:overflow-y-auto"
    >
      <p className="type-label pb-3 text-text-muted">On this page</p>
      <ul className="flex flex-col border-l border-border">
        {headings.map((h) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              aria-current={active === h.id ? 'location' : undefined}
              className={cn(
                '-ml-px flex min-h-9 items-center border-l-2 py-1.5 pl-3 type-body-dense transition-colors duration-150',
                active === h.id
                  ? 'border-brand-primary text-text-primary'
                  : 'border-transparent text-text-secondary hover:text-text-primary',
              )}
            >
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
