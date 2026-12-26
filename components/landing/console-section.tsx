import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { SITE } from '@/config/site'

import { CONSOLE_AUDIENCES } from './product-facts'

const BRAND_ACCOUNT_MAILTO = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent('Brand account request')}`

/**
 * The web console, for the people who run things. Two audiences side by side on one surface,
 * split by a hairline (no card per audience, no icons). Each column ends in one real action:
 * clubs sign in; brands ask for an account by email (brand roles are granted by the team).
 */
export function ConsoleSection() {
  return (
    <section
      id="console"
      aria-labelledby="console-title"
      className="landing-section border-b border-border"
    >
      <div className="landing-container flex flex-col gap-12">
        <header className="flex max-w-[44rem] flex-col gap-4">
          <p className="type-eyebrow">This website</p>
          <h2
            id="console-title"
            className="type-hero-section text-balance text-text-primary"
          >
            A console for the people who run things.
          </h2>
          <p className="type-lead text-text-secondary">
            Riders use the app. This site is where club managers and brand owners do the
            admin work on a big screen, with the same account they ride with.
          </p>
        </header>

        <div className="grid overflow-hidden rounded-lg border border-border bg-surface md:grid-cols-2">
          {CONSOLE_AUDIENCES.map((audience, index) => (
            <div
              key={audience.id}
              className={
                index === 0
                  ? 'flex flex-col gap-5 p-6 md:p-8'
                  : 'flex flex-col gap-5 border-t border-border p-6 md:border-t-0 md:border-l md:p-8'
              }
            >
              <div className="flex flex-col gap-2">
                <p className="type-label text-text-muted">{audience.label}</p>
                <h3 className="type-headline text-text-primary">{audience.title}</h3>
                <p className="type-body text-text-secondary">{audience.body}</p>
              </div>
              <ul className="flex flex-col divide-y divide-hairline border-y border-hairline">
                {audience.items.map((item) => (
                  <li key={item} className="py-3 type-body text-text-primary">
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-1">
                {audience.id === 'clubs' ? (
                  <Button asChild>
                    <Link href="/login">Sign in to the console</Link>
                  </Button>
                ) : (
                  <Button asChild variant="secondary">
                    <a href={BRAND_ACCOUNT_MAILTO}>Ask for a brand account</a>
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
