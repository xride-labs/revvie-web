import type { Metadata } from 'next'
import Link from 'next/link'

import { ErrorState } from '@/components/patterns/error-state'
import { KeyValueList, type KeyValueItem } from '@/components/patterns/key-value'
import { Logo } from '@/components/patterns/logo'
import { OpenInAppButton } from '@/components/share/open-in-app-button'
import { StatusPanel } from '@/components/share/status-panel'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getSession } from '@/core/auth/session'
import { GatewayError } from '@/core/http/errors'
import type { BusinessDetails } from '@/entities/business/model'
import { getBusiness } from '@/features/business/server'

interface PageProps {
  params: Promise<{ id: string }>
}

/**
 * Business profile (`/b/:id`), linked from the club console, the brand portal and admin
 * approvals. `GET /business/:id` requires a session (the backend blocks anonymous scraping)
 * and hides unapproved businesses from everyone but their owner, so this page has a
 * signed-out state and a not-found state. Not indexed.
 */
export const metadata: Metadata = {
  title: 'Business profile',
  robots: { index: false, follow: false },
}

type Result =
  | { state: 'signed-out' }
  | { state: 'not-found' }
  | { state: 'error'; error: { message: string; correlationId?: string } }
  | { state: 'ok'; business: BusinessDetails }

async function load(id: string): Promise<Result> {
  try {
    const session = await getSession()
    if (!session) return { state: 'signed-out' }
    return { state: 'ok', business: await getBusiness(id) }
  } catch (error) {
    if (error instanceof GatewayError && (error.status === 404 || error.status === 400)) {
      return { state: 'not-found' }
    }
    if (error instanceof GatewayError && (error.status === 401 || error.status === 403)) {
      return { state: 'signed-out' }
    }
    return {
      state: 'error',
      error: {
        message: error instanceof Error ? error.message : 'Unknown error',
        correlationId: error instanceof GatewayError ? error.correlationId : undefined,
      },
    }
  }
}

function websiteHref(url: string): string | null {
  try {
    const parsed = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : null
  } catch {
    return null
  }
}

/**
 * Same labels as BRAND_CATEGORY_LABEL in config/nav/brand-nav.ts. Not imported from there:
 * that module pulls in client-only Phosphor icons, which a Server Component cannot load.
 */
const CATEGORY_LABEL: Record<string, string> = {
  BRAND: 'Brand',
  GEAR_SELLER: 'Gear seller',
  HELMET_SELLER: 'Helmet seller',
  PARTS_SELLER: 'Parts seller',
  MARKETPLACE_SELLER: 'Marketplace seller',
  SERVICE_STORE: 'Service store',
  MECHANIC: 'Mechanic',
  CONSULTATION: 'Consultation',
  CLUB: 'Club',
}

const LINK = 'text-brand-primary-text underline-offset-4 hover:underline break-all'

function contactItems(b: BusinessDetails): KeyValueItem[] {
  const site = b.websiteUrl ? websiteHref(b.websiteUrl) : null
  const address = [b.addressLine1, b.addressLine2, b.city, b.region, b.country]
    .filter(Boolean)
    .join(', ')
  return [
    {
      label: 'Phone',
      value: b.phone ? (
        <a href={`tel:${b.phone.replace(/[^\d+]/g, '')}`} className={LINK}>
          {b.phone}
        </a>
      ) : null,
    },
    {
      label: 'Email',
      value: b.email ? (
        <a href={`mailto:${b.email}`} className={LINK}>
          {b.email}
        </a>
      ) : null,
    },
    {
      label: 'Website',
      value:
        b.websiteUrl && site ? (
          <a href={site} target="_blank" rel="noopener noreferrer" className={LINK}>
            {b.websiteUrl.replace(/^https?:\/\//i, '')}
          </a>
        ) : (
          b.websiteUrl
        ),
    },
    { label: 'Address', value: address || null },
  ].filter((item) => item.value)
}

/** Seller details buyers must be able to see under the e-commerce rules. */
function sellerItems(b: BusinessDetails): KeyValueItem[] {
  return [
    { label: 'Registered name', value: b.legalName },
    { label: 'Registered address', value: b.registeredAddress },
    { label: 'GSTIN', value: b.gstin },
    { label: 'Udyam number', value: b.udyamNumber },
    { label: 'Complaints', value: b.grievanceContact },
  ].filter((item) => item.value)
}

const VERIFICATION_LABEL: Record<
  string,
  { label: string; tone: 'warning' | 'danger' | 'info' }
> = {
  PENDING: { label: 'Draft, not submitted', tone: 'info' },
  SUBMITTED: { label: 'Waiting for review', tone: 'warning' },
  REJECTED: { label: 'Not approved', tone: 'danger' },
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex h-16 items-center border-b border-border px-4 sm:px-6">
        <Logo href="/" />
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
    </div>
  )
}

export default async function BusinessProfilePage({ params }: PageProps) {
  const { id } = await params
  const result = await load(id)
  const here = `/b/${encodeURIComponent(id)}`

  if (result.state === 'signed-out') {
    return (
      <Shell>
        <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16">
          <StatusPanel
            art="lock"
            title="Sign in to see this business"
            description="Business profiles on Revvie are visible to signed-in members. Riders can see them in the Android app."
            actions={
              <>
                <Button asChild>
                  <Link href={`/login?next=${encodeURIComponent(here)}`}>Sign in</Link>
                </Button>
                <OpenInAppButton kind="business" id={id} />
              </>
            }
          />
        </div>
      </Shell>
    )
  }

  if (result.state === 'not-found') {
    return (
      <Shell>
        <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16">
          <StatusPanel
            art="compass"
            title="Business not found"
            description="This business doesn't exist, was removed, or hasn't been approved yet."
            actions={
              <Button asChild variant="secondary">
                <Link href="/">Go to Revvie</Link>
              </Button>
            }
          />
        </div>
      </Shell>
    )
  }

  if (result.state === 'error') {
    return (
      <Shell>
        <div className="mx-auto max-w-xl px-4 py-16">
          <h1 className="sr-only">Business profile</h1>
          <ErrorState
            variant="panel"
            what="load this business"
            error={result.error}
            actions={
              <Button asChild variant="secondary">
                <Link href={here}>Try again</Link>
              </Button>
            }
          />
        </div>
      </Shell>
    )
  }

  const b = result.business
  const categories = b.categories.map((c) => CATEGORY_LABEL[c] ?? c).join(' · ')
  const status = VERIFICATION_LABEL[b.verification]
  const canManage = !!b.viewerRole || b.viewerPermissions.length > 0
  const contact = contactItems(b)
  const seller = sellerItems(b)

  return (
    <Shell>
      <article className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 md:px-6">
        {b.bannerUrl && (
          <img
            src={b.bannerUrl}
            alt=""
            className="aspect-[3/1] w-full rounded-lg border border-border bg-elevated object-cover"
            decoding="async"
          />
        )}

        <header className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            {b.logoUrl && (
              <img
                src={b.logoUrl}
                alt={`${b.displayName} logo`}
                width={64}
                height={64}
                className="size-16 shrink-0 rounded-lg border border-border bg-elevated object-cover"
                decoding="async"
              />
            )}
            <div className="min-w-0">
              {categories && <p className="type-eyebrow">{categories}</p>}
              <h1 className="mt-1 type-display-lg break-words text-text-primary">
                {b.displayName}
              </h1>
              {b.tagline && (
                <p className="mt-2 type-body text-text-secondary">{b.tagline}</p>
              )}
              {status && (
                <Badge tone={status.tone} className="mt-3">
                  {status.label}
                </Badge>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 md:justify-end">
            {canManage && (
              <Button asChild>
                <Link href="/brand/dashboard">Manage in brand portal</Link>
              </Button>
            )}
            <OpenInAppButton kind="business" id={b.id} />
          </div>
        </header>

        {b.description && (
          <section aria-labelledby="about-title" className="max-w-[68ch]">
            <h2 id="about-title" className="type-section text-text-primary">
              About
            </h2>
            <p className="mt-2 type-body whitespace-pre-line text-text-secondary">
              {b.description}
            </p>
          </section>
        )}

        {contact.length > 0 && (
          <section aria-labelledby="contact-title">
            <h2 id="contact-title" className="type-section text-text-primary">
              Contact
            </h2>
            <KeyValueList items={contact} columns={2} className="mt-2" />
          </section>
        )}

        {seller.length > 0 && (
          <section aria-labelledby="seller-title">
            <h2 id="seller-title" className="type-section text-text-primary">
              Seller details
            </h2>
            <KeyValueList items={seller} columns={2} className="mt-2" />
          </section>
        )}
      </article>
    </Shell>
  )
}
