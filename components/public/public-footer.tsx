import Link from 'next/link'

import { Logo } from '@/components/patterns/logo'
import { CONTACT_MAILTO, DOWNLOAD_HREF, SITE } from '@/config/site'

/**
 * Public footer: real links only (no placeholder social profiles until Revvie has handles),
 * the current year computed at render, and the launch status from config/site.ts.
 */
const COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Get the Android app', href: DOWNLOAD_HREF },
      { label: 'Marketplace', href: '/marketplace' },
      { label: 'Events', href: '/events' },
      { label: 'Console sign in', href: '/login' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Contact', href: '/contact' },
      { label: 'Email us', href: CONTACT_MAILTO },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Terms', href: '/terms' },
      { label: 'Privacy', href: '/privacy' },
      { label: 'Refunds', href: '/refund' },
      { label: 'How we order results', href: '/ranking' },
      { label: 'Child safety', href: '/child-safety' },
      { label: 'Delete account', href: '/delete-account' },
    ],
  },
] as const

export function PublicFooter() {
  const year = new Date().getFullYear()
  return (
    <footer className="border-t border-border bg-canvas">
      <div className="mx-auto grid max-w-[80rem] gap-10 px-4 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)] lg:px-6">
        <div className="flex flex-col gap-3">
          <Logo href="/" />
          <p className="max-w-[36ch] type-body-dense text-text-secondary">{SITE.launchStatus}</p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title} className="flex flex-col gap-2">
            <p className="type-label text-text-muted">{col.title}</p>
            <ul className="flex flex-col">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="inline-flex min-h-9 items-center type-body-dense text-text-secondary transition-colors hover:text-text-primary"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-hairline">
        <p className="mx-auto max-w-[80rem] px-4 py-5 type-caption text-text-muted lg:px-6">
          © {year} {SITE.company}
        </p>
      </div>
    </footer>
  )
}
