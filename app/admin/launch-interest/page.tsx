import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowSquareOutIcon } from '@phosphor-icons/react/ssr'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
// Direct files, not the barrel: this is a server component.
import { CopyButton } from '@/components/patterns/copy-button'
import { EmptyState } from '@/components/patterns/empty-state'
import { PageHeader } from '@/components/patterns/page-header'
import { SectionHeader } from '@/components/patterns/section-header'
import { INVITE_REQUEST_HREF, SITE } from '@/config/site'
import { getSession } from '@/core/auth/session'
import { isConsoleAdmin } from '@/features/admin/access'

import { embeddableSheetUrl, responsesSheetUrl } from './_lib/sheet'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Invite requests' }

/**
 * Closed-beta invite requests (formerly "Launch interest").
 *
 * Requests are submitted through the public form at /launch/interest (a Google Form) and land
 * in its responses sheet. Revvie's backend has no invite list, so there is nothing to approve
 * or send from here: the page links the sheet and says so plainly.
 *
 * Rendered on the server: the sheet URL holds people's names and emails, so it is read from
 * the environment only after an Admin/Co-admin session is confirmed, and never reaches a
 * browser that isn't one (G-A15). The admin layout gates too; this check stands on its own.
 */
export default async function AdminInviteRequestsPage() {
  const session = await getSession().catch(() => null)
  if (!session) redirect('/admin')
  if (!isConsoleAdmin(session.user.roles)) redirect('/admin')

  const sheetUrl = responsesSheetUrl(process.env.GOOGLE_FORM_RESPONSES_URL)
  const embedUrl = sheetUrl ? embeddableSheetUrl(sheetUrl) : null
  const publicFormUrl = `${SITE.url.replace(/\/+$/, '')}${INVITE_REQUEST_HREF}`

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Invite requests"
        description="People asking to join the closed beta. They fill in the request form on the website, and each answer is added to a Google Sheet. Revvie doesn’t keep an invite list of its own yet, so you review requests and send invites from the sheet and your email."
        actions={
          sheetUrl ? (
            <Button asChild size="sm">
              <a href={sheetUrl} target="_blank" rel="noreferrer">
                Open responses sheet
                <ArrowSquareOutIcon size={18} aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </Button>
          ) : undefined
        }
      />

      {!sheetUrl ? (
        <Card>
          <EmptyState
            bare
            title="The responses sheet isn’t connected"
            description="Set GOOGLE_FORM_RESPONSES_URL on the web project to the sheet’s https address, then redeploy. Until then, requests still reach the sheet; they just aren’t linked here."
          />
        </Card>
      ) : embedUrl ? (
        <section aria-labelledby="responses" className="flex flex-col gap-3">
          <SectionHeader
            id="responses"
            title="Responses"
            description="A read-only view of the sheet. You must be signed in to Google with access to it; if it stays blank, use Open responses sheet."
          />
          <Card padding="none" className="overflow-hidden">
            <iframe
              title="Invite request responses"
              src={embedUrl}
              className="h-[70vh] min-h-[480px] w-full border-0 bg-surface"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-popups"
            />
          </Card>
        </section>
      ) : (
        <Card>
          <p className="type-body-dense text-text-secondary">
            The configured address isn’t a Google Sheet, so it can’t be shown here. Use Open
            responses sheet.
          </p>
        </Card>
      )}

      <section aria-labelledby="sources" className="flex flex-col gap-3">
        <SectionHeader id="sources" title="Where requests come from" />
        <Card padding="none" className="gap-0 overflow-hidden">
          <ul className="divide-y divide-hairline">
            <li className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="type-title-sm text-text-primary">Request form on the website</p>
                <p className="break-all type-caption text-text-muted">{publicFormUrl}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <CopyButton
                  value={publicFormUrl}
                  label="Copy link"
                  what="request form link"
                  variant="secondary"
                  size="sm"
                />
                <Button asChild variant="ghost" size="sm">
                  <Link href={INVITE_REQUEST_HREF} target="_blank" rel="noreferrer">
                    Open
                    <span className="sr-only"> the request form (opens in a new tab)</span>
                  </Link>
                </Button>
              </div>
            </li>
            <li className="flex flex-col gap-1 px-4 py-3">
              <p className="type-title-sm text-text-primary">Email</p>
              <p className="type-body-dense text-text-secondary">
                When the form can’t be used, the site offers an email to {SITE.contactEmail}{' '}
                with the subject “Revvie beta invite request”. Those requests are in that inbox,
                not in the sheet.
              </p>
            </li>
          </ul>
        </Card>
      </section>
    </div>
  )
}
