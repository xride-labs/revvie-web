import { APP_FEATURE_GROUPS, PRO_SUMMARY } from './product-facts'

/**
 * "What the app does": the spec-rail feature list (01 §4.13 item 15: no bento grid, no icon
 * tiles). A sticky heading on the left, three groups of plain title + sentence rows on the
 * right, separated by hairlines. Copy comes from product-facts.ts (checked against the code).
 */
export function AppSection() {
  return (
    <section
      id="app"
      aria-labelledby="app-title"
      className="landing-section border-b border-border"
    >
      <div className="landing-container grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <header className="flex flex-col gap-4 lg:sticky lg:top-28 lg:self-start">
          <p className="type-eyebrow">The rider app</p>
          <h2 id="app-title" className="type-hero-section text-balance text-text-primary">
            Built around the ride, not the feed.
          </h2>
          <p className="max-w-[46ch] type-lead text-text-secondary">
            Riding happens in the Android app. Everything listed here works in the closed
            beta today.
          </p>
        </header>

        <div className="flex flex-col gap-12">
          {APP_FEATURE_GROUPS.map((group) => (
            <div key={group.id} className="flex flex-col">
              <h3 className="type-label pb-3 text-text-muted">{group.label}</h3>
              <ul className="grid border-t border-border sm:grid-cols-2 sm:gap-x-10">
                {group.items.map((item) => (
                  <li
                    key={item.title}
                    className="flex flex-col gap-1.5 border-b border-hairline py-5"
                  >
                    <p className="type-title text-text-primary">{item.title}</p>
                    <p className="type-body text-text-secondary">{item.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="max-w-[60ch] type-body text-text-secondary">{PRO_SUMMARY}</p>
        </div>
      </div>
    </section>
  )
}
