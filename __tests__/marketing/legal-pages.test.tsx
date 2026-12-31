import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import AboutPage from '@/app/(company)/about/page'
import ChildSafetyPage from '@/app/(company)/child-safety/page'
import ContactPage from '@/app/(company)/contact/page'
import PrivacyPage from '@/app/(company)/privacy/page'
import RankingPage from '@/app/(company)/ranking/page'
import RefundPage from '@/app/(company)/refund/page'
import TermsPage from '@/app/(company)/terms/page'

const PAGES = {
  about: AboutPage,
  childSafety: ChildSafetyPage,
  contact: ContactPage,
  privacy: PrivacyPage,
  ranking: RankingPage,
  refund: RefundPage,
  terms: TermsPage,
}

function text(page: keyof typeof PAGES) {
  const Page = PAGES[page]
  const { container } = render(<Page />)
  return { container, text: container.textContent ?? '' }
}

function hrefs(container: HTMLElement) {
  return Array.from(container.querySelectorAll('a')).map(
    (a) => a.getAttribute('href') ?? '',
  )
}

const names = Object.keys(PAGES) as (keyof typeof PAGES)[]

describe('company and policy pages', () => {
  it.each(names)('%s renders one heading and no unfilled blanks', (name) => {
    const page = text(name)
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(page.text).not.toMatch(/\bTBD\b|\bTODO\b|lorem ipsum|_{3,}|\[[A-Z][^\]]*\]/i)
    // Nothing the company has not supplied: no company number, GSTIN or phone number.
    expect(page.text).not.toMatch(/\b[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}\b/)
    expect(page.text).not.toMatch(/\b\d{2}[A-Z]{5}\d{4}[A-Z]\dZ[A-Z\d]\b/)
    expect(page.text).not.toMatch(/\+91|\b[6-9]\d{9}\b|1800[- ]?\d{3}/)
  })

  it.each(['contact', 'privacy', 'refund', 'terms'] as const)(
    '%s gives the complaints desk with one clock: 24 hours, then 7 days',
    (name) => {
      const page = text(name)
      expect(page.text).toContain(
        'Krithik M, Grievance Officer and nodal contact person, XRide Labs',
      )
      expect(page.text).toContain('Koramangala, Bengaluru')
      // Not a registered company, so no page may say it is one.
      expect(page.text).not.toMatch(/incorporated under|private limited|pvt\.? ltd/i)
      expect(page.text).toMatch(/acknowledged within 24 hours/i)
      expect(page.text).toMatch(/resolved within 7 days/i)
      expect(hrefs(page.container)).toContain(
        'mailto:hello@xride-labs.in?subject=Grievance',
      )
    },
  )

  it.each(['about', 'contact'] as const)(
    '%s shows the legal name, website and customer care email',
    (name) => {
      const page = text(name)
      expect(page.text).toContain('XRide Labs')
      expect(page.text).toContain('revvie.xride-labs.in')
      expect(page.text).toContain('hello@xride-labs.in')
      expect(hrefs(page.container)).toContain('/ranking')
    },
  )

  it('refund terms cover bookings and tickets, with no cancellation fee', () => {
    const page = text('refund')
    expect(screen.getByRole('heading', { name: /service bookings/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /event tickets/i })).toBeInTheDocument()
    expect(page.text).toMatch(/no cancellation fee/i)
    expect(page.text).toMatch(/cancels the event[^.]*full refund/i)
    expect(page.text).toMatch(/pay the organiser directly at the gate/i)
  })

  it('refund and contact give the cancel path the app really has', () => {
    for (const name of ['refund', 'contact'] as const) {
      const page = text(name)
      expect(page.text).not.toMatch(/Cancel Subscription|Subscription status|Manage billing/)
      // app/settings/subscription.tsx: "Cancel plan", or "Cancel by email" in the Google Play build
      expect(page.text).toContain('Cancel plan')
      expect(page.text).toContain('Cancel by email')
    }
  })

  // What Google Play asks of a social and safety app's public pages.
  it('privacy names the app, the developer and what leaves the phone', () => {
    const page = text('privacy')
    expect(page.text).toContain('Revvie')
    expect(page.text).toContain('XRide Labs')
    for (const fact of [
      /phone contacts/i,
      /push-to-talk/i,
      /OpenRouter/,
      /blood\s+group/i,
      /about 1 km/i,
      /collects location data[^.]*even when the app is closed or not in use/i,
      /do not use your phone.s advertising ID/i,
      /18 and over/i,
    ]) {
      expect(page.text).toMatch(fact)
    }
    expect(page.text).not.toMatch(/AAID|\bAWS\b|under the age of 13/)
    expect(hrefs(page.container)).toContain('/delete-account')
    expect(hrefs(page.container)).toContain('/child-safety')
  })

  it('terms are for adults only and ban child exploitation', () => {
    const page = text('terms')
    expect(page.text).toMatch(/at least 18 years of age/i)
    expect(page.text).not.toMatch(/between\s+13 and 18|parental consent/i)
    expect(page.text).toMatch(/sexually exploits or endangers a child/i)
    expect(hrefs(page.container)).toContain('/child-safety')
    expect(hrefs(page.container)).toContain('/delete-account')
  })

  it('child safety standards ban CSAE and say how to report it and to whom', () => {
    const page = text('childSafety')
    expect(page.text).toContain('XRide Labs')
    expect(page.text).toContain('Revvie')
    expect(page.text).toMatch(/child sexual abuse and exploitation \(CSAE\)/i)
    expect(page.text).toMatch(/\(CSAM\)/)
    expect(page.text).toMatch(/Report in the app/)
    expect(page.text).toContain('NCMEC')
    expect(page.text).toContain('cybercrime.gov.in')
    expect(page.text).toContain('Krithik M, child safety contact')
    expect(hrefs(page.container)).toContain(
      'mailto:hello@xride-labs.in?subject=Child%20safety',
    )
  })

  it('terms cover bookings, tickets, payment modes and the ranking page', () => {
    const page = text('terms')
    expect(
      screen.getByRole('heading', { name: /bookings and event tickets/i }),
    ).toBeInTheDocument()
    expect(page.text).toMatch(/only after you confirm it/i)
    expect(hrefs(page.container)).toContain('/ranking')
  })
})

describe('how we order results', () => {
  it('explains every list and how paid placements are marked', () => {
    const page = text('ranking')
    for (const name of [
      /paid placement/i,
      /marketplace/i,
      /events/i,
      /businesses and services/i,
      /offers/i,
      /clubs and rides/i,
    ]) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    }
    expect(page.text).toContain('Sponsored')
    expect(page.text).toMatch(/Revvie Pro/)
    expect(hrefs(page.container)).toContain('/contact#grievances')
  })

  // Matches marketplaceList.service: a running boost leads the default order only.
  it('says a featured listing leads the default order only', () => {
    const page = text('ranking')
    expect(page.text).toMatch(/up to 30 days/i)
    expect(page.text).toMatch(/any other way, it gets no head\s+start/i)
    expect(page.text).not.toMatch(/including when you sort by price/i)
  })

  // Matches the app's Rides tab, which re-sorts by date what the server sends newest first.
  it('does not claim the app lists rides newest first', () => {
    const page = text('ranking')
    expect(page.text).toMatch(/website's list of upcoming rides/i)
    expect(page.text).toMatch(/upcoming rides soonest first/i)
  })

  it('keeps the office hours off the complaints clock', () => {
    const page = text('contact')
    expect(page.text).toMatch(/general questions: monday to friday/i)
  })

  it('the contact page has the anchor the other pages point at', () => {
    const { container } = text('contact')
    expect(container.querySelector('#grievances')).not.toBeNull()
  })
})
