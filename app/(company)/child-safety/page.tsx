import type { Metadata } from 'next'
import Link from 'next/link'

import {
  LegalCallout,
  LegalLayout,
  LegalSection as Section,
} from '@/components/landing/legal-layout'
import { SITE } from '@/config/site'

export const metadata: Metadata = {
  title: 'Child safety standards',
  description:
    'Revvie, made by XRide Labs, prohibits child sexual abuse and exploitation. How to report it, what we do, and who to contact.',
  alternates: { canonical: '/child-safety' },
}

const REPORT_MAILTO = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent('Child safety')}`

export default function ChildSafetyPage() {
  return (
    <LegalLayout
      title="Child safety standards"
      subtitle="Revvie, made by XRide Labs, does not allow child sexual abuse and exploitation (CSAE) in any form."
      lastUpdated="December 31, 2026"
    >
      <div className="flex flex-col gap-12">
        <Section title="1. Who Revvie is for">
          <p>
            Revvie is a social and safety app for motorcycle riders, and it is only for
            people aged 18 or over. If we learn that an account belongs to someone under
            18, we remove it.
          </p>
        </Section>

        <Section title="2. What is not allowed">
          <p>We have zero tolerance. Nobody may use Revvie to:</p>
          <ul>
            <li>
              make, upload, share, store, ask for or link to child sexual abuse material
              (CSAM), including drawn or AI-generated images
            </li>
            <li>sexualise a child in any way</li>
            <li>groom a child, or try to get close to one for sexual purposes</li>
            <li>threaten or blackmail a child, including sextortion</li>
            <li>traffic, sell or recruit a child, or advertise or arrange any of this</li>
            <li>share advice, links or coded language that helps someone do any of it</li>
          </ul>
          <p>
            These standards are part of our <Link href="/terms">Terms</Link>. Breaking
            them closes the account.
          </p>
        </Section>

        <Section title="3. How to report">
          <p>
            Use <strong>Report</strong> in the app:
          </p>
          <ul>
            <li>
              on a rider&apos;s profile, a ride, a club, an event, a business page, a
              marketplace listing or an ad
            </li>
            <li>in a chat, including a club&apos;s chat</li>
            <li>on a single message: press and hold it</li>
          </ul>
          <p>
            You can also block a rider so they cannot contact you. For anything with no
            Report button, or if you do not use the app, email{' '}
            <a href={REPORT_MAILTO}>{SITE.contactEmail}</a> with “Child safety” in the
            subject. Anyone can report, with or without an account.
          </p>
          <p>
            Never download, screenshot or forward abusive material. Tell us where it is:
            the profile, chat or page, and when you saw it.
          </p>
        </Section>

        <Section title="4. What we do">
          <ul>
            <li>
              We look at child safety reports before anything else and acknowledge them
              within 24 hours.
            </li>
            <li>We remove the content and close the account behind it.</li>
            <li>
              We keep the evidence the law requires us to keep and give it to the police
              when lawfully asked.
            </li>
            <li>
              We report child sexual abuse material and related offences to the police
              through India&apos;s National Cyber Crime Reporting Portal
              (cybercrime.gov.in), or to the National Center for Missing &amp; Exploited
              Children (NCMEC) where it is the right authority.
            </li>
          </ul>
          <p>
            We follow the laws that apply to us, including the Protection of Children from
            Sexual Offences Act, 2012, the Information Technology Act, 2000 and the
            Information Technology (Intermediary Guidelines and Digital Media Ethics Code)
            Rules, 2021.
          </p>
        </Section>

        <Section title="5. If a child is in danger now">
          <p>
            Call <strong>112</strong>, India&apos;s emergency number, or Childline on{' '}
            <strong>1098</strong>. You can also report online at{' '}
            <a href="https://cybercrime.gov.in" rel="noreferrer">
              cybercrime.gov.in
            </a>
            .
          </p>
        </Section>

        <Section title="6. Child safety contact">
          <p>The person responsible for child safety on Revvie:</p>
          <LegalCallout>
            <p>
              <strong>{SITE.grievanceOfficer}</strong>, child safety contact,{' '}
              {SITE.company}
            </p>
            <p>{SITE.address}</p>
            <p>
              Email <a href={REPORT_MAILTO}>{SITE.contactEmail}</a> with “Child safety” in
              the subject.
            </p>
          </LegalCallout>
        </Section>
      </div>
    </LegalLayout>
  )
}
