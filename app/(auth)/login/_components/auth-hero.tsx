import { Logo } from '@/components/patterns/logo'
import { PhotoBackdrop } from '@/components/patterns/photo'

/** What each console really offers today (no roadmap items, no invented numbers). */
const CONSOLES = [
  {
    name: 'Club console',
    what: 'Members, roles and join requests, rides, events and shared expenses.',
  },
  {
    name: 'Brand portal',
    what: 'Products, services, campaigns, discounts and your storefront.',
  },
  {
    name: 'Admin console',
    what: 'Moderation, approvals and platform settings, for the Revvie team.',
  },
] as const

/** Left half of the sign-in screen (lg and up): the licensed group-ride photo with a scrim. */
export function AuthHero() {
  return (
    <PhotoBackdrop
      name="welcome-group"
      scrim="full"
      priority
      sizes="(min-width: 1024px) 50vw, 1px"
      objectPosition="40% center"
      className="hidden min-h-dvh lg:block"
    >
      <div className="flex min-h-dvh flex-col justify-between p-10 xl:p-14">
        <Logo href="/" size={36} priority />

        <div className="max-w-[34rem]">
          <p className="type-label text-ink-on-photo-muted">Closed beta</p>
          <p className="mt-3 type-hero-section text-ink-on-photo">
            The console for the people who run the ride.
          </p>
          <p className="mt-4 max-w-[52ch] type-body text-ink-on-photo-muted">
            Riding happens in the Revvie Android app. This site is where club managers,
            brand owners and the Revvie team do the work behind it.
          </p>

          <dl className="mt-8 divide-y divide-photo-glass-border border-y border-photo-glass-border">
            {CONSOLES.map((c) => (
              <div
                key={c.name}
                className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4"
              >
                <dt className="type-title-sm text-ink-on-photo">{c.name}</dt>
                <dd className="type-body-dense text-ink-on-photo-muted">{c.what}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </PhotoBackdrop>
  )
}
