import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRightIcon, CaretDownIcon } from '@phosphor-icons/react/dist/ssr'

import {
  CompanyPage,
  GrievanceCallout,
  LEGAL_PROSE,
  WEBSITE,
} from '@/components/landing/legal-layout'
import { CopyButton } from '@/components/patterns/copy-button'
import { KeyValueList } from '@/components/patterns/key-value'
import { Button } from '@/components/ui/button'
import { CONTACT_MAILTO, DOWNLOAD_HREF, INVITE_REQUEST_HREF, SITE } from '@/config/site'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'How to reach the Revvie team: support, billing, brand accounts, safety reports and partnerships, all by email at hello@xride-labs.in.',
  alternates: { canonical: '/contact' },
}

/** Email is the only real channel Revvie has today (no phone line, no social handles). */
function mailto(subject: string) {
  return `mailto:${SITE.contactEmail}?subject=${encodeURIComponent(subject)}`
}

const TOPICS = [
  {
    title: 'Account and app support',
    body: 'Sign-in problems, bugs, or something in the app not working as it should.',
    subject: 'Support request',
  },
  {
    title: 'Billing and refunds',
    body: 'Revvie Pro charges, cancellations and refund requests. Include the email on your account.',
    subject: 'Billing or refund',
  },
  {
    title: 'Brand accounts',
    body: 'Dealers, gear sellers, workshops and service stores who want a Brand Portal account.',
    subject: 'Brand account request',
  },
  {
    title: 'Safety reports',
    body: 'Urgent safety concerns that in-app reporting cannot handle. These are read first.',
    subject: 'Safety report',
  },
  {
    title: 'Partners, press and investors',
    body: 'Building something for riders, writing about Revvie, or want to talk about the company.',
    subject: 'Talking to Revvie',
  },
] as const

const FAQS: { q: string; a: React.ReactNode }[] = [
  {
    q: 'How do I get into the beta?',
    a: (
      <>
        Revvie is in closed beta and invite only.{' '}
        <Link href={INVITE_REQUEST_HREF}>Request an invite</Link>, then{' '}
        <Link href={DOWNLOAD_HREF}>install the Android app</Link> and sign in with the
        email your invite was sent to.
      </>
    ),
  },
  {
    q: 'Is there an iPhone app?',
    a: 'Not yet. During the beta, Revvie is available on Android only, as a direct download from this site.',
  },
  {
    q: 'How do I sign in? I cannot find a password reset.',
    a: 'Revvie has no passwords. Enter your email to get a one-time sign-in code, or continue with Google. If you have added a passkey in the app, you can use that too.',
  },
  {
    q: 'Can I use Revvie on the web?',
    a: 'The website is a console for club managers, brand owners and the Revvie team. Riding, chat, your garage and your profile live in the Android app.',
  },
  {
    q: 'How do I cancel Revvie Pro?',
    a: 'In the app, open Settings, tap your plan at the top, then choose Cancel plan (some versions of the app show Cancel by email instead). Your Pro access continues until the end of the period you have paid for. You can also email us to cancel.',
  },
  {
    q: 'I was charged but did not get Pro. What do I do?',
    a: (
      <>
        <a href={mailto('Billing or refund')}>Email us</a> with your account email and the
        payment reference from your receipt. A charge for something you did not get is
        refunded as set out in the <Link href="/refund">Refund Policy</Link>.
      </>
    ),
  },
  {
    q: 'How do I delete my account?',
    a: (
      <>
        In the app, open Settings and choose Delete Account, or use our{' '}
        <Link href="/delete-account">delete your account</Link> page. Deletion is
        permanent: there is no grace period, and signing in again creates a new account.
        The <Link href="/privacy">Privacy Policy</Link> explains what happens to your
        data.
      </>
    ),
  },
  {
    q: 'How do I report a rider, post or club?',
    a: 'Use Report in the app on the post, profile, ride or listing. Our moderators review every report. For anything urgent, email us with "Safety report" in the subject.',
  },
]

export default function ContactPage() {
  return (
    <CompanyPage
      eyebrow="Contact"
      title="Talk to the Revvie team."
      subtitle="Email is the fastest way to reach us. We reply to general questions on working days, usually within two business days. Complaints have a faster clock, set out below."
    >
      <div className="flex flex-col gap-20">
        <section
          aria-labelledby="email-title"
          className="flex flex-col gap-5 border-b border-border pb-12 md:flex-row md:items-end md:justify-between"
        >
          <div className="flex min-w-0 flex-col gap-2">
            <h2 id="email-title" className="type-label text-text-muted">
              Email
            </h2>
            <div className="flex min-w-0 items-center gap-1">
              <a
                href={CONTACT_MAILTO}
                className="min-w-0 truncate type-hero-section text-text-primary underline-offset-8 hover:underline"
              >
                {SITE.contactEmail}
              </a>
              <CopyButton value={SITE.contactEmail} what="email address" />
            </div>
            <p className="type-body text-text-secondary">
              General questions: Monday to Friday, 10:00 to 19:00 IST, except public
              holidays.
            </p>
          </div>
          <Button asChild size="lg" className="shrink-0">
            <a href={CONTACT_MAILTO}>Write to us</a>
          </Button>
        </section>

        <section
          aria-labelledby="topics-title"
          className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16"
        >
          <div className="flex flex-col gap-3">
            <h2
              id="topics-title"
              className="type-hero-section text-balance text-text-primary"
            >
              What is it about?
            </h2>
            <p className="type-body text-text-secondary">
              Pick a topic and your email opens with the right subject line, so it reaches
              the right person sooner.
            </p>
          </div>
          <ul className="flex flex-col border-t border-border">
            {TOPICS.map((t) => (
              <li key={t.title} className="border-b border-hairline">
                <a
                  href={mailto(t.subject)}
                  className="group flex items-center justify-between gap-6 py-5 transition-colors duration-150 hover:bg-surface md:px-3"
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="type-title text-text-primary">{t.title}</span>
                    <span className="type-body-dense text-text-secondary">{t.body}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 font-display text-sm font-semibold text-brand-primary-text">
                    Email
                    <ArrowUpRightIcon size={16} aria-hidden />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="faq-title"
          className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16"
        >
          <div className="flex flex-col gap-3">
            <h2
              id="faq-title"
              className="type-hero-section text-balance text-text-primary"
            >
              Before you write
            </h2>
            <p className="type-body text-text-secondary">
              Quick answers to the questions we get most.
            </p>
          </div>
          <div className="flex flex-col border-t border-border">
            {FAQS.map((faq) => (
              <details key={faq.q} className="group border-b border-hairline">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 type-title text-text-primary transition-colors duration-150 hover:text-text-primary md:px-3 [&::-webkit-details-marker]:hidden">
                  <span>{faq.q}</span>
                  <CaretDownIcon
                    size={18}
                    aria-hidden
                    className="shrink-0 text-text-muted transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
                  />
                </summary>
                <div className={cn('max-w-[64ch] pb-5 md:px-3', LEGAL_PROSE)}>
                  <p>{faq.a}</p>
                </div>
              </details>
            ))}
          </div>
        </section>

        <section
          id="grievances"
          aria-labelledby="grievances-title"
          className="grid scroll-mt-24 gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16"
        >
          <div className="flex flex-col gap-3">
            <h2
              id="grievances-title"
              className="type-hero-section text-balance text-text-primary"
            >
              Complaints
            </h2>
            <p className="type-body text-text-secondary">
              For anything that has gone wrong: an order, a listing, a post, a charge or
              your data.
            </p>
          </div>
          <div className={cn('max-w-[68ch]', LEGAL_PROSE)}>
            <GrievanceCallout />
          </div>
        </section>

        <section
          aria-labelledby="company-title"
          className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16"
        >
          <h2
            id="company-title"
            className="type-hero-section text-balance text-text-primary"
          >
            Company details
          </h2>
          <KeyValueList
            columns={2}
            items={[
              { label: 'Business name', value: SITE.company },
              { label: 'Operating as', value: SITE.name },
              { label: 'Website', value: WEBSITE },
              { label: 'Address', value: SITE.address },
              { label: 'Grievance and nodal officer', value: SITE.grievanceOfficer },
              { label: 'Email', value: SITE.contactEmail, copyable: SITE.contactEmail },
              {
                label: 'Lists and search',
                value: (
                  <Link
                    href="/ranking"
                    className="text-brand-primary-text underline underline-offset-4 hover:decoration-2"
                  >
                    How we order results
                  </Link>
                ),
              },
            ]}
          />
        </section>
      </div>
    </CompanyPage>
  )
}
