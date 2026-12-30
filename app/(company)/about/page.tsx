import type { Metadata } from 'next'
import Link from 'next/link'

import { CompanyPage, LEGAL_PROSE, WEBSITE } from '@/components/landing/legal-layout'
import {
  APP_FEATURE_GROUPS,
  CONSOLE_AUDIENCES,
  PRO_SUMMARY,
} from '@/components/landing/product-facts'
import { KeyValueList } from '@/components/patterns/key-value'
import { Button } from '@/components/ui/button'
import { CONTACT_MAILTO, DOWNLOAD_HREF, SITE } from '@/config/site'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'About',
  description:
    'Revvie is built by XRide Labs in India: the app for motorcycle clubs and group rides, now in closed beta on Android.',
  alternates: { canonical: '/about' },
}

const VALUES = [
  {
    title: 'Community first',
    body: 'Every feature starts with one question: does this make riding with other people better? Commercial ideas come second to that.',
  },
  {
    title: 'Safety built in',
    body: 'SOS alerts, emergency contacts, and crash and snatch detection are part of the core app, not an add-on.',
  },
  {
    title: 'Designed for riding',
    body: 'Gloves, helmets and bright sun shape the app: large controls, high-contrast type and as few taps as possible.',
  },
  {
    title: 'Indian roads, global ambition',
    body: 'We started in India because its riding culture is unlike anywhere else. The roads we build for are everywhere.',
  },
]

export default function AboutPage() {
  return (
    <CompanyPage
      eyebrow="About"
      title="The social layer for motorcycle culture."
      subtitle="Revvie is built by XRide Labs, a team of riders in India. We make the tools clubs and riders were missing: one place to plan the ride, ride it together and settle up after."
    >
      <div className="flex flex-col gap-20">
        <AboutBlock title="Who we are">
          <p>
            Revvie is the flagship product of <strong>{SITE.company}</strong>. It started
            with a simple frustration: the motorcycle community is huge, passionate and
            deeply connected offline, but scattered online.
          </p>
          <p>
            Riders organise rides, find clubs and buy gear across a patchwork of WhatsApp
            groups, social pages and spreadsheets. We thought a platform built for this
            culture, rather than adapted from a generic social app, would do it better.
          </p>
        </AboutBlock>

        <AboutBlock title="What we believe">
          <dl className="grid gap-x-10 border-t border-border sm:grid-cols-2">
            {VALUES.map((v) => (
              <div
                key={v.title}
                className="flex flex-col gap-1.5 border-b border-hairline py-5"
              >
                <dt className="type-title text-text-primary">{v.title}</dt>
                <dd>{v.body}</dd>
              </div>
            ))}
          </dl>
        </AboutBlock>

        <AboutBlock
          title="What Revvie does today"
          intro={
            <>
              The rider app is on Android, in closed beta and invite only.{' '}
              <Link href={DOWNLOAD_HREF}>Get the app</Link>.
            </>
          }
        >
          <div className="flex flex-col gap-8">
            {APP_FEATURE_GROUPS.map((group) => (
              <div key={group.id}>
                <h3 className="type-label pb-3 text-text-muted">{group.label}</h3>
                <dl className="grid gap-x-10 border-t border-border sm:grid-cols-2">
                  {group.items.map((item) => (
                    <div
                      key={item.title}
                      className="flex flex-col gap-1.5 border-b border-hairline py-4"
                    >
                      <dt className="type-title-sm text-text-primary">{item.title}</dt>
                      <dd>{item.body}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
            <p>{PRO_SUMMARY}</p>
          </div>
        </AboutBlock>

        <AboutBlock
          title="The web console"
          intro="This website is a console for the people who run things. Riders use the app."
        >
          <dl className="grid gap-x-10 border-t border-border md:grid-cols-2">
            {CONSOLE_AUDIENCES.map((a) => (
              <div
                key={a.id}
                className="flex flex-col gap-1.5 border-b border-hairline py-5"
              >
                <dt className="type-title text-text-primary">{a.label}</dt>
                <dd>{a.items.join(' · ')}</dd>
              </div>
            ))}
          </dl>
        </AboutBlock>

        <AboutBlock title="Our story">
          <p>
            XRide Labs was founded in India by motorcycle riders who were spending more
            time managing group chats than riding. The idea was simple: organising a ride
            with your club should be as easy as posting a story.
          </p>
          <p>
            We spent months talking to riders across India, from weekend riders to serious
            tourers, to understand what they needed. The answer kept coming back the same:
            less friction, more riding together.
          </p>
          <p>
            Revvie is now in a closed, invite-only beta on Android. The riders and clubs
            in it shape the product with their feedback, bug reports and honest opinions
            about what works and what does not.
          </p>
        </AboutBlock>

        <AboutBlock title="Company details">
          <KeyValueList
            columns={2}
            items={[
              { label: 'Business name', value: SITE.company },
              { label: 'Operating as', value: SITE.name },
              { label: 'Website', value: WEBSITE },
              { label: 'Address', value: SITE.address },
              { label: 'Grievance and nodal officer', value: SITE.grievanceOfficer },
              {
                label: 'Email',
                value: <a href={CONTACT_MAILTO}>{SITE.contactEmail}</a>,
              },
              {
                label: 'Lists and search',
                value: <Link href="/ranking">How we order results</Link>,
              },
            ]}
          />
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild>
              <a href={CONTACT_MAILTO}>Email us</a>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/contact">Contact options</Link>
            </Button>
          </div>
        </AboutBlock>
      </div>
    </CompanyPage>
  )
}

function AboutBlock({
  title,
  intro,
  children,
}: {
  title: string
  intro?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
      <div className="flex flex-col gap-3">
        <h2 className="type-hero-section text-balance text-text-primary">{title}</h2>
        {intro && (
          <p className={cn('type-body text-text-secondary', LEGAL_PROSE)}>{intro}</p>
        )}
      </div>
      <div className={cn('flex max-w-[68ch] flex-col gap-4', LEGAL_PROSE)}>
        {children}
      </div>
    </section>
  )
}
