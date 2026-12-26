'use client'

import { useMemo, useState } from 'react'
import { EnvelopeSimpleIcon } from '@phosphor-icons/react'

import { useAdminViewer } from '@/components/admin/admin-viewer'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import {
  ErrorState,
  PageHeader,
  SectionHeader,
  describeError,
} from '@/components/patterns'
import type { BrandingConfig } from '@/entities/admin/model'
import {
  useGetBrandingQuery,
  useSendBrandTestEmailMutation,
  useUpdateBrandingMutation,
} from '@/features/admin/api'
import { SCHEMES, type SchemeId } from '@/lib/theme/schemes'
import { cn } from '@/lib/utils'
import { isApprovedBrandFont } from '@/store/slices/brandingSlice'

import { AssetField } from './_components/asset-field'
import {
  EMAIL_FONTS,
  EMAIL_SCHEMES,
  SCHEME_EMAIL_COLORS,
  brandingChanges,
  matchEmailScheme,
  validateBranding,
  type BrandingErrors,
} from './_lib/email-look'

function trimmed(b: BrandingConfig): BrandingConfig {
  return {
    ...b,
    siteName: b.siteName.trim(),
    siteUrl: b.siteUrl.trim(),
    supportEmail: b.supportEmail.trim(),
    tagline: b.tagline.trim(),
    emailHeaderBadge: b.emailHeaderBadge.trim(),
  }
}

/**
 * Branding (`GET/PUT /admin/branding`): the name, logos and look of the emails Revvie sends.
 * Since the redesign nothing here restyles the web or mobile apps (G-A14): colours are one of
 * the app's own schemes and the font is one of the two approved families. The old live
 * "preview" of a mocked app screen is gone; a real test email is the preview.
 */
export default function AdminBrandingPage() {
  const branding = useGetBrandingQuery()
  const [update, updateState] = useUpdateBrandingMutation()
  const [draft, setDraft] = useState<BrandingConfig | null>(null)
  const [showErrors, setShowErrors] = useState(false)
  const [testOpen, setTestOpen] = useState(false)

  const base = branding.data
  const current = draft ?? base
  const changes = useMemo(
    () => (base && draft ? brandingChanges(base, trimmed(draft)) : {}),
    [base, draft],
  )
  const dirty = Object.keys(changes).length > 0
  const errors: BrandingErrors = current && showErrors ? validateBranding(trimmed(current)) : {}

  const set = <K extends keyof BrandingConfig>(key: K, value: BrandingConfig[K]) => {
    if (!current) return
    setDraft({ ...current, [key]: value })
  }

  const setScheme = (id: SchemeId) => {
    if (!current) return
    setDraft({ ...current, ...SCHEME_EMAIL_COLORS[id] })
  }

  const save = async () => {
    if (!current || !base) return
    const next = trimmed(current)
    const found = validateBranding(next)
    if (Object.keys(found).length > 0) {
      setShowErrors(true)
      toast.error('Fix the highlighted fields first')
      return
    }
    try {
      await update(brandingChanges(base, next)).unwrap()
      setDraft(null)
      setShowErrors(false)
      toast.success('Branding saved', {
        description: 'New emails use it straight away.',
      })
    } catch (err) {
      toast.error('Couldn’t save branding', { description: describeError(err).message })
    }
  }

  if (branding.isError && !base) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title="Branding" />
        <ErrorState
          what="load branding"
          error={branding.error}
          onRetry={() => void branding.refetch()}
          retrying={branding.isFetching}
        />
      </div>
    )
  }

  const scheme = current ? matchEmailScheme(current) : null
  const fontApproved = current ? isApprovedBrandFont(current.fontFamily) : true

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Branding"
        description="The name, logos and look of the emails Revvie sends. The web and mobile apps always use the design system’s own colours and fonts; nothing here changes them."
        actions={
          <Button variant="secondary" size="sm" onClick={() => setTestOpen(true)} disabled={!base}>
            <EnvelopeSimpleIcon size={18} aria-hidden />
            Send a test email
          </Button>
        }
      />

      {!current ? (
        <div className="flex flex-col gap-4" aria-busy="true">
          <Skeleton className="h-64 w-full rounded-lg" />
          <Skeleton className="h-56 w-full rounded-lg" />
          <Skeleton className="h-48 w-full rounded-lg" />
        </div>
      ) : (
        <form
          id="branding-form"
          className="flex max-w-3xl flex-col gap-8"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void save()
          }}
        >
          <section aria-labelledby="identity" className="flex flex-col gap-3">
            <SectionHeader
              id="identity"
              title="Identity"
              description="Shown in every email’s header and footer."
            />
            <Card className="gap-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Name" error={errors.siteName}>
                  <Input
                    value={current.siteName}
                    maxLength={50}
                    onChange={(e) => set('siteName', e.target.value)}
                  />
                </FormField>
                <FormField label="Tagline" optional error={errors.tagline}>
                  <Input
                    value={current.tagline}
                    maxLength={100}
                    onChange={(e) => set('tagline', e.target.value)}
                  />
                </FormField>
                <FormField
                  label="Web address"
                  hint="Where email buttons and links point."
                  error={errors.siteUrl}
                >
                  <Input
                    type="url"
                    inputMode="url"
                    value={current.siteUrl}
                    onChange={(e) => set('siteUrl', e.target.value)}
                  />
                </FormField>
                <FormField
                  label="Support email"
                  hint="Printed in the footer for replies."
                  error={errors.supportEmail}
                >
                  <Input
                    type="email"
                    inputMode="email"
                    value={current.supportEmail}
                    onChange={(e) => set('supportEmail', e.target.value)}
                  />
                </FormField>
                <FormField
                  label="Header label"
                  hint="The small label above each email’s title, up to 30 characters."
                  error={errors.emailHeaderBadge}
                >
                  <Input
                    value={current.emailHeaderBadge}
                    maxLength={30}
                    onChange={(e) => set('emailHeaderBadge', e.target.value)}
                  />
                </FormField>
              </div>
            </Card>
          </section>

          <section aria-labelledby="assets" className="flex flex-col gap-3">
            <SectionHeader
              id="assets"
              title="Logos"
              description="Uploaded to the media store as soon as you pick a file; saved with the rest of the form."
            />
            <Card className="gap-0 divide-y divide-hairline p-5">
              <AssetField
                label="Email icon"
                description="Square mark at the top of every email. 512 × 512 PNG works best."
                type="icon"
                value={current.iconUrl}
                error={errors.iconUrl}
                onChange={(url) => set('iconUrl', url)}
              />
              <AssetField
                label="Logo"
                description="Used when no icon is set, and by the public branding record."
                type="logo"
                value={current.logoUrl}
                error={errors.logoUrl}
                onChange={(url) => set('logoUrl', url)}
              />
              <AssetField
                label="Favicon"
                description="Optional. Kept on the branding record for clients that ask for it."
                type="favicon"
                value={current.faviconUrl}
                error={errors.faviconUrl}
                onChange={(url) => set('faviconUrl', url)}
                onRemove={() => set('faviconUrl', null)}
              />
            </Card>
          </section>

          <section aria-labelledby="look" className="flex flex-col gap-3">
            <SectionHeader
              id="look"
              title="Email look"
              description="Colours come from the app’s own schemes. Only dark schemes whose accent keeps white button text readable are offered."
            />
            <Card className="gap-5 p-5">
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 type-title-sm text-text-primary">Colour scheme</legend>
                {!scheme ? (
                  <p className="type-body-dense text-warning-text">
                    The saved colours don’t match any scheme. Pick one to replace them.
                  </p>
                ) : null}
                <div className="grid gap-2 sm:grid-cols-3">
                  {EMAIL_SCHEMES.map((s) => {
                    const colors = SCHEME_EMAIL_COLORS[s.id]
                    const checked = scheme === s.id
                    return (
                      <label
                        key={s.id}
                        className={cn(
                          'flex min-h-14 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 transition-colors',
                          'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-primary',
                          checked
                            ? 'border-brand-primary bg-brand-primary-soft'
                            : 'border-border hover:bg-elevated',
                        )}
                      >
                        <input
                          type="radio"
                          name="email-scheme"
                          value={s.id}
                          checked={checked}
                          onChange={() => setScheme(s.id)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden
                          className="flex h-8 w-12 shrink-0 items-center justify-end overflow-hidden rounded-xs border border-border pr-1"
                          style={{ background: colors.canvasColor }}
                        >
                          <span
                            className="size-4 rounded-full"
                            style={{ background: colors.primaryColor }}
                          />
                        </span>
                        <span className="type-body-dense text-text-primary">
                          {SCHEMES.find((x) => x.id === s.id)?.label ?? s.label}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 type-title-sm text-text-primary">Font</legend>
                {!fontApproved ? (
                  <p className="type-body-dense text-warning-text">
                    The saved font, “{current.fontFamily}”, isn’t part of the design system. Pick
                    one of these and save.
                  </p>
                ) : null}
                <div className="grid gap-2 sm:grid-cols-2">
                  {EMAIL_FONTS.map((f) => {
                    const checked = current.fontFamily === f.value
                    return (
                      <label
                        key={f.value}
                        className={cn(
                          'flex min-h-14 cursor-pointer flex-col justify-center gap-0.5 rounded-md border px-3 py-2 transition-colors',
                          'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-primary',
                          checked
                            ? 'border-brand-primary bg-brand-primary-soft'
                            : 'border-border hover:bg-elevated',
                        )}
                      >
                        <input
                          type="radio"
                          name="email-font"
                          value={f.value}
                          checked={checked}
                          onChange={() => set('fontFamily', f.value)}
                          className="sr-only"
                        />
                        <span
                          className={cn(
                            'type-body text-text-primary',
                            f.value === 'Chakra Petch' ? 'font-display font-semibold' : 'font-sans',
                          )}
                        >
                          {f.label}
                        </span>
                        <span className="type-caption text-text-muted">{f.hint}</span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            </Card>
          </section>
        </form>
      )}

      {current && (dirty || updateState.isLoading) ? (
        <div
          role="region"
          aria-label="Unsaved branding changes"
          className="sticky bottom-4 z-20 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-lg border border-glass-border bg-glass px-4 py-3 shadow-floating backdrop-blur"
        >
          <p className="type-body-dense text-text-secondary">You have unsaved changes.</p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={updateState.isLoading}
              onClick={() => {
                setDraft(null)
                setShowErrors(false)
              }}
            >
              Discard
            </Button>
            <Button
              type="submit"
              form="branding-form"
              size="sm"
              loading={updateState.isLoading}
              loadingText="Saving"
            >
              Save changes
            </Button>
          </div>
        </div>
      ) : null}

      {testOpen ? (
        <TestEmailDialog dirty={dirty} onClose={() => setTestOpen(false)} />
      ) : null}
    </div>
  )
}

function TestEmailDialog({ dirty, onClose }: { dirty: boolean; onClose: () => void }) {
  const viewer = useAdminViewer()
  const [to, setTo] = useState(viewer.email ?? '')
  const [send, { isLoading }] = useSendBrandTestEmailMutation()
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim())

  return (
    <Dialog open onOpenChange={(o) => !o && !isLoading && onClose()}>
      <DialogContent size="form">
        <DialogHeader>
          <DialogTitle>Send a test email</DialogTitle>
          <DialogDescription>
            Sends the welcome email with the saved branding.
            {dirty ? ' Your unsaved changes are not included; save first to test them.' : ''}
          </DialogDescription>
        </DialogHeader>
        <form
          id="test-email"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!valid) return
            try {
              const res = await send({ to: to.trim() }).unwrap()
              toast.success(`Test email sent to ${res.recipient}`)
              onClose()
            } catch (err) {
              toast.error('Couldn’t send the test email', {
                description: describeError(err).message,
              })
            }
          }}
        >
          <FormField
            label="Send to"
            error={to && !valid ? 'Enter an email address.' : undefined}
          >
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </FormField>
        </form>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" form="test-email" loading={isLoading} disabled={!valid}>
            Send
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
