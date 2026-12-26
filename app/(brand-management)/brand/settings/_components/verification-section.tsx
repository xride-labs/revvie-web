'use client'

import { useEffect, useState } from 'react'
import { ArrowSquareOutIcon, CheckCircleIcon, CircleIcon } from '@phosphor-icons/react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SectionHeader } from '@/components/patterns'
import { formatDate } from '@/components/brand/format'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import {
  useAttachDocumentsMutation,
  useSubmitBusinessMutation,
} from '@/features/business/api'
import { businessDocumentSchema } from '@/features/business/schemas'
import type { BusinessProfile } from '@/entities/business/model'

const DOC_TYPES: { value: string; label: string }[] = [
  { value: 'GST_CERTIFICATE', label: 'GST registration certificate' },
  { value: 'BUSINESS_PAN', label: 'Business PAN card' },
  { value: 'TRADE_LICENSE', label: 'Trade licence or shop registration' },
  { value: 'CERTIFICATE_OF_INCORPORATION', label: 'Certificate of incorporation' },
  { value: 'BRAND_AUTHORIZATION', label: 'Brand authorisation letter' },
]
const DOC_LABEL = Object.fromEntries(DOC_TYPES.map((d) => [d.value, d.label]))

const STATUS = {
  PENDING: { label: 'Not submitted', tone: 'neutral' },
  SUBMITTED: { label: 'In review', tone: 'info' },
  APPROVED: { label: 'Verified', tone: 'live' },
  REJECTED: { label: 'Changes requested', tone: 'danger' },
} as const

function isHttpUrl(v: string) {
  try {
    const u = new URL(v)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

/**
 * Verification: documents are attached as links (`POST /business/:id/documents` takes URLs;
 * there is no document upload endpoint), then `POST /business/:id/submit` puts the business
 * in the admin review queue. Submit needs a description and a phone or email (backend check).
 */
export function VerificationSection({ business }: { business: BusinessProfile }) {
  const [attach, { isLoading: attaching }] = useAttachDocumentsMutation()
  const [submit, { isLoading: submitting }] = useSubmitBusinessMutation()
  const [docType, setDocType] = useState(DOC_TYPES[0].value)
  const [docUrl, setDocUrl] = useState('')
  const [urlError, setUrlError] = useState<string | undefined>()

  // Links to /brand/settings#verification arrive before this section has rendered.
  useEffect(() => {
    if (window.location.hash === '#verification') {
      document.getElementById('verification')?.scrollIntoView({ block: 'start' })
    }
  }, [])

  const docs = (Array.isArray(business.documents) ? business.documents : [])
    .map((d) => businessDocumentSchema.safeParse(d))
    .filter((r) => r.success)
    .map((r) => r.data!)
  const status = STATUS[business.verification] ?? STATUS.PENDING
  const canSubmit = business.verification === 'PENDING' || business.verification === 'REJECTED'
  const requirements = [
    { label: 'A description of your business', done: !!business.description?.trim() },
    {
      label: 'A phone number or email for riders',
      done: !!(business.phone?.trim() || business.email?.trim()),
    },
  ]
  const ready = requirements.every((r) => r.done)

  const addDocument = async (e: React.FormEvent) => {
    e.preventDefault()
    const url = docUrl.trim()
    if (!isHttpUrl(url)) {
      setUrlError('Paste a full link starting with https://')
      document.getElementById('doc-url')?.focus()
      return
    }
    try {
      await attach({ id: business.id, data: { documents: [{ type: docType, url }] } }).unwrap()
      toastSuccess('Document added')
      setDocUrl('')
    } catch (err) {
      toastFailure('add the document', err)
    }
  }

  const submitForReview = async () => {
    try {
      await submit(business.id).unwrap()
      toastSuccess('Submitted for review', 'The Revvie team reviews it and updates the status here.')
    } catch (err) {
      toastFailure('submit for review', err)
    }
  }

  return (
    <section id="verification" aria-labelledby="verification-heading" className="scroll-mt-20">
      <SectionHeader
        id="verification-heading"
        title="Verification"
        description="Verified businesses appear in rider discovery."
        action={
          <Badge tone={status.tone} dot>
            {status.label}
          </Badge>
        }
      />
      <Card padding="lg" className="gap-5">
        {business.verification === 'REJECTED' && (
          <Alert variant="destructive">
            <AlertTitle>The review team asked for changes</AlertTitle>
            <AlertDescription>
              {business.verificationNotes || 'Update your profile or documents, then submit again.'}
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-2">
          <p className="type-label text-text-muted">Documents</p>
          {docs.length === 0 ? (
            <p className="type-body-dense text-text-secondary">
              No documents yet. Documents help the review, but are not required to submit.
            </p>
          ) : (
            <ul className="divide-y divide-hairline rounded-sm border border-border">
              {docs.map((d, i) => (
                <li key={`${d.url}-${i}`} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="type-body-dense text-text-primary">
                      {DOC_LABEL[d.type] ?? d.type}
                    </span>
                    <span className="type-caption text-text-secondary">
                      Added {formatDate(d.uploadedAt)}
                    </span>
                  </span>
                  <Button asChild variant="ghost" size="icon-sm" className="text-text-secondary">
                    <a
                      href={d.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${DOC_LABEL[d.type] ?? d.type} in a new tab`}
                    >
                      <ArrowSquareOutIcon size={18} />
                    </a>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {business.verification !== 'APPROVED' && (
          <form noValidate onSubmit={addDocument} className="flex flex-col gap-3">
            <p className="type-caption text-text-secondary">
              Share a document from cloud storage (Google Drive, Dropbox, OneDrive) and paste a
              view link. Anyone with the link can open it, so share it with view access only.
            </p>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,220px)_1fr]">
              <div className="flex flex-col gap-[7px]">
                <Label htmlFor="doc-type">Document</Label>
                <Select value={docType} onValueChange={setDocType}>
                  <SelectTrigger id="doc-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DOC_TYPES.map((d) => (
                      <SelectItem key={d.value} value={d.value}>
                        {d.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <FormField label="Link" error={urlError}>
                <Input
                  id="doc-url"
                  type="url"
                  inputMode="url"
                  value={docUrl}
                  onChange={(e) => {
                    setDocUrl(e.target.value)
                    setUrlError(undefined)
                  }}
                  placeholder="https://"
                />
              </FormField>
            </div>
            <Button type="submit" variant="secondary" className="self-start" loading={attaching}>
              Add document
            </Button>
          </form>
        )}

        {canSubmit && (
          <div className="flex flex-col gap-3 border-t border-hairline pt-4">
            <p className="type-label text-text-muted">Before you submit</p>
            <ul className="flex flex-col gap-2">
              {requirements.map((r) => (
                <li key={r.label} className="flex items-center gap-2 type-body-dense">
                  {r.done ? (
                    <CheckCircleIcon size={20} weight="fill" className="text-brand-primary" aria-hidden />
                  ) : (
                    <CircleIcon size={20} className="text-text-muted" aria-hidden />
                  )}
                  <span className={r.done ? 'text-text-secondary' : 'text-text-primary'}>
                    {r.label}
                    <span className="sr-only">{r.done ? ' (done)' : ' (missing)'}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Button
              className="self-start"
              onClick={submitForReview}
              loading={submitting}
              disabled={!ready}
            >
              {business.verification === 'REJECTED' ? 'Submit again' : 'Submit for review'}
            </Button>
            {!ready && (
              <p className="type-caption text-text-secondary">
                Save the missing details in the profile below first.
              </p>
            )}
          </div>
        )}
      </Card>
    </section>
  )
}
