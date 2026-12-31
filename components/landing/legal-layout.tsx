import * as React from 'react'

import { SITE } from '@/config/site'
import { cn } from '@/lib/utils'

import { OnThisPage } from './on-this-page'

/**
 * Shared body for the company pages (/about, /child-safety, /contact, /delete-account,
 * /privacy, /ranking, /refund, /terms).
 * The public header and footer come from app/(company)/layout.tsx; this renders the page title
 * block and the reading column. Long legal documents get an "On this page" index (built from
 * the h2s, sticky on wide screens).
 */

/** Reading styles for long-form copy. Applied once on the article so page markup stays plain. */
export const LEGAL_PROSE = cn(
  'type-body text-text-secondary md:text-[1.0625rem] md:leading-[1.65rem]',
  '[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mt-2 [&_li]:pl-1 [&_li]:marker:text-text-muted',
  '[&_strong]:text-text-primary',
  // Text links only: buttons rendered as <a> (data-slot="button") keep their own styles.
  '[&_a:not([data-slot=button])]:text-brand-primary-text [&_a:not([data-slot=button])]:underline [&_a:not([data-slot=button])]:underline-offset-4 [&_a:not([data-slot=button]):hover]:decoration-2',
)

interface PageIntroProps {
  eyebrow: string
  title: string
  subtitle?: React.ReactNode
  meta?: React.ReactNode
}

function PageIntro({ eyebrow, title, subtitle, meta }: PageIntroProps) {
  return (
    <header className="border-b border-border">
      <div className="landing-container flex flex-col gap-4 pt-14 pb-10 md:pt-20 md:pb-14">
        <p className="type-eyebrow">{eyebrow}</p>
        <h1 className="max-w-[22ch] type-hero text-balance text-text-primary">{title}</h1>
        {subtitle && (
          <p className="max-w-[60ch] type-lead text-text-secondary">{subtitle}</p>
        )}
        {meta && <p className="type-caption text-text-muted">{meta}</p>}
      </div>
    </header>
  )
}

export function LegalLayout({
  title,
  subtitle,
  lastUpdated,
  children,
}: {
  title: string
  subtitle?: string
  /** Shown verbatim ("June 27, 2026"); change it only when the policy text changes. */
  lastUpdated: string
  children: React.ReactNode
}) {
  return (
    <>
      <PageIntro
        eyebrow="Legal"
        title={title}
        subtitle={subtitle}
        meta={<>Last updated {lastUpdated}</>}
      />
      <div className="landing-container grid gap-10 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-16">
        <article data-legal-article className={cn('max-w-[68ch] min-w-0', LEGAL_PROSE)}>
          {children}
        </article>
        <OnThisPage />
      </div>
    </>
  )
}

/** About / Contact: same title block, no "last updated", no index. */
export function CompanyPage({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string
  title: string
  subtitle?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <>
      <PageIntro eyebrow={eyebrow} title={title} subtitle={subtitle} />
      <div className="landing-container py-12 md:py-16">{children}</div>
    </>
  )
}

/** "1. Information We Collect" -> "information-we-collect" (stable anchors for the index). */
export function legalAnchor(title: string): string {
  return title
    .toLowerCase()
    .replace(/^[\d.\s]+/, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function LegalSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  const id = legalAnchor(title)
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-4 scroll-mt-24 type-headline text-text-primary">
        {title}
      </h2>
      <div className="[&>*+*]:mt-3">{children}</div>
    </section>
  )
}

export function LegalSubsection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="pt-3 first:pt-0">
      <h3 className="mb-2 type-title text-text-primary">{title}</h3>
      <div className="[&>*+*]:mt-3">{children}</div>
    </div>
  )
}

/** One bordered block for contact details inside a document (never nested in another box). */
export function LegalCallout({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-5 [&>*+*]:mt-1.5">
      {children}
    </div>
  )
}

/** The public website as the policies name it (SITE.url can be a preview deployment). */
export const WEBSITE = 'revvie.xride-labs.in'

export const GRIEVANCE_HREF = `mailto:${SITE.contactEmail}?subject=Grievance`

/**
 * The one complaints desk every policy page points at, so no two pages can promise different
 * times. The clock is the strictest one that applies (24 hours to acknowledge, 7 days to
 * resolve). Change it here only, and only if the inbox is really watched to it.
 */
export function GrievanceCallout() {
  return (
    <LegalCallout>
      <p>
        <strong>{SITE.grievanceOfficer}</strong>, Grievance Officer and nodal contact
        person, {SITE.company}
      </p>
      <p>{SITE.address}</p>
      <p>
        Email <a href={GRIEVANCE_HREF}>{SITE.contactEmail}</a> with “Grievance” in the
        subject. Include the email on your account and the booking, ticket, listing, post
        or charge it is about.
      </p>
      <p>
        Acknowledged within 24 hours, with a copy of your complaint as we recorded it.
        Resolved within 7 days.
      </p>
      <p className="type-caption text-text-muted">
        Nothing here limits your right to go to a consumer commission, the National
        Consumer Helpline or any other authority.
      </p>
    </LegalCallout>
  )
}
