import type { Metadata } from 'next'
import {
  LegalLayout,
  LegalSection as Section,
  LegalSubsection as Subsection,
} from '@/components/landing/legal-layout'

export const metadata: Metadata = {
  title: 'How we order results',
  description:
    'What decides the order of listings, events, businesses, offers, clubs and rides on Revvie, and which places are paid for.',
  alternates: { canonical: '/ranking' },
}

/**
 * Every statement here describes backend or app code. Change this page in the same release as
 * the ordering it describes:
 * - marketplace: services/marketplace/marketplaceList.service.ts, routes/public/public.routes.ts
 * - "near you" rows: services/feed/feed.service.ts (the *_WEIGHTS constants)
 * - ads: services/ads/delivery.service.ts (audienceMatch, rank)
 * - events, offers, businesses, clubs, rides: the orderBy of each list route
 * - the app's Rides tab, which re-sorts by date: mobile app/(tabs)/rides.tsx
 *
 * Publish it only with the backend that stops featured listings leading a chosen sort and
 * lets only staff feature an offer.
 */
export default function RankingPage() {
  return (
    <LegalLayout
      title="How we order results"
      subtitle="What decides the order of each list on Revvie, with what counts most first, and which places are paid for."
      lastUpdated="December 30, 2026"
    >
      <div className="flex flex-col gap-12">
        <Section title="1. Paid placement">
          <p>
            Two things on Revvie are paid placement, and each carries a Sponsored or
            Featured label. No business can pay for a higher place in the business
            directory, in nearby services, in offers or in events.
          </p>
          <Subsection title="1.1 Featured listings">
            <p>
              A seller with a Revvie Pro subscription can feature their own marketplace
              listing for up to 30 days. While it is featured it comes before the others
              in the default order, newest first. If you sort any other way, it gets no
              head start. Rows of listings in the app headed Featured or Recommended are
              filled with featured listings, or with the newest ones when there are none.
            </p>
          </Subsection>
          <Subsection title="1.2 Ads">
            <p>
              A business asks for an ad and sets its budget, and we review it before it
              runs. Ads are marked Sponsored and are shown only to riders on the Free and
              Lite plans. An ad can reach you only if you are in the audience the business
              chose (distance from the business, type of bike), it has budget left, you
              have not hidden it, and you have seen it fewer than four times that day.
              Among those, the order depends on:
            </p>
            <ol>
              <li>How often riders who see the ad tap it.</li>
              <li>Whether it matches interests on your profile.</li>
              <li>How much of its budget is used: the more used, the lower.</li>
              <li>An element of chance, so that ads take turns.</li>
            </ol>
          </Subsection>
        </Section>

        <Section title="2. Marketplace">
          <p>
            Your filters decide which listings appear: category, condition, price range,
            search words and, when you choose a place, the distance from it. Search words
            are matched against the title and description, and a closer match does not
            move a listing up. Listings shared only with a club are not shown here.
          </p>
          <p>In the default order, shown as Newest where you pick a sort:</p>
          <ol>
            <li>Featured listings first.</li>
            <li>Then the newest.</li>
          </ol>
          <p>
            If you choose a different order, that alone decides: price low to high, price
            high to low, average review rating, trending (most offers, then most riders
            interested) or, where it is offered, nearest first. Listings that are level
            appear newest first.
          </p>
          <p>
            The short rows of listings near you in the app are picked from the newest
            listings within the distance and shown nearest first; being featured does not
            count there. Inside a club&apos;s own market, featured listings come first,
            then the newest.
          </p>
        </Section>

        <Section title="3. Events">
          <p>
            Events appear by start date, the soonest first; past events show the most
            recent first. Nothing else moves an event up. Our team can mark an event as
            featured, and you can filter to those, but that does not change the order of
            the full list.
          </p>
        </Section>

        <Section title="4. Businesses and services">
          <p>Only businesses our team has approved are listed.</p>
          <ul>
            <li>
              <strong>Business directory:</strong> newest on Revvie first. Category and
              search (name, tagline, city) only decide who appears.
            </li>
            <li>
              <strong>Nearby services:</strong> nearest first.
            </li>
            <li>
              <strong>Businesses near you on the app&apos;s home screen:</strong> taken
              from the newest within the distance, then ordered by distance, then how
              complete the profile is, then how recently the business joined (in its first
              week only).
            </li>
            <li>
              <strong>A business&apos;s own page:</strong> products marked as featured
              first, then newest; services in the order the business added them.
            </li>
          </ul>
        </Section>

        <Section title="5. Offers">
          <p>
            Only offers valid today from approved businesses are shown. Offers marked as
            featured come first, then the ones that stay valid the longest. Our team
            chooses which offers are featured, and that is not a paid placement. The
            offers row on the app&apos;s home screen holds featured offers only.
          </p>
        </Section>

        <Section title="6. Clubs and rides">
          <ul>
            <li>
              <strong>Club list:</strong> most members first. The large cards at the top
              of the app&apos;s club discovery screen are the clubs with the most members.
            </li>
            <li>
              <strong>Clubs near you:</strong> distance, then number of members, then
              equally the club&apos;s reputation and how new it is (its first 14 days).
              Clubs without a map location fill any places left over, most members first.
            </li>
            <li>
              <strong>New clubs:</strong> clubs within the distance that are less than 14
              days old, newest first.
            </li>
            <li>
              <strong>Ride lists:</strong> the website&apos;s list of upcoming rides shows
              the newest posted first. The app&apos;s Rides tab shows live rides first,
              then upcoming rides soonest first, then finished and cancelled rides latest
              first.
            </li>
            <li>
              <strong>Rides near you:</strong> distance, then equally the number of riders
              joined, how recently the ride was posted (its first week) and how soon it
              starts (the next 48 hours). The app&apos;s Upcoming Rides row uses the same
              measures, and rides that score about the same appear soonest first.
            </li>
          </ul>
          <p>
            The Featured row of rides on the app&apos;s home screen holds rides picked by
            our team. It is not sold.
          </p>
        </Section>

        <Section title="7. Questions and complaints">
          <p>
            Apart from ads, the order does not depend on who you are or what you have done
            on Revvie. Distance is measured from where you are or from the place you
            choose. If a list does not behave as this page says, tell our{' '}
            <a href="/contact#grievances">complaints desk</a>.
          </p>
        </Section>
      </div>
    </LegalLayout>
  )
}
