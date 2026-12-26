'use client'

import { useState } from 'react'
import { PencilSimpleIcon, PlusIcon, StarIcon, TrashIcon } from '@phosphor-icons/react'

import { ConfirmDialog, EmptyState, ErrorState, RowActions } from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { toast } from '@/components/ui/sonner'
import {
  useCreateEmergencyContactMutation,
  useDeleteEmergencyContactMutation,
  useGetEmergencyContactsQuery,
  useUpdateEmergencyContactMutation,
} from '@/features/account/api'
import {
  emergencyContactInputSchema,
  type EmergencyContact,
  type EmergencyContactInput,
} from '@/features/account/schemas'

import { RowsSkeleton, SettingsGroup } from './setting-rows'

type Editing = { mode: 'create' } | { mode: 'edit'; contact: EmergencyContact } | null

/** Emergency contacts (G-R13). Triggering SOS stays in the app; this is the address book. */
export function SafetyTab() {
  const { data, error, isLoading, isFetching, refetch } = useGetEmergencyContactsQuery()
  const [editing, setEditing] = useState<Editing>(null)
  const [removing, setRemoving] = useState<EmergencyContact | null>(null)
  const [update] = useUpdateEmergencyContactMutation()
  const [remove, { isLoading: deleting }] = useDeleteEmergencyContactMutation()

  if (isLoading) return <RowsSkeleton rows={2} />
  if (error || !data) {
    return (
      <ErrorState
        what="load your emergency contacts"
        error={error}
        onRetry={refetch}
        retrying={isFetching}
      />
    )
  }

  const makePrimary = async (c: EmergencyContact) => {
    try {
      await update({ id: c.id, data: { isPrimary: true } }).unwrap()
      toast.success(`${c.name} is now your primary contact`)
    } catch {
      toast.error("Couldn't change your primary contact. Try again.")
    }
  }

  const handleRemove = async () => {
    if (!removing) return
    try {
      await remove(removing.id).unwrap()
      toast.success(`${removing.name} removed`)
      setRemoving(null)
    } catch {
      toast.error("Couldn't remove the contact. Try again.")
    }
  }

  const addButton = (
    <Button size="sm" onClick={() => setEditing({ mode: 'create' })}>
      <PlusIcon size={18} weight="bold" aria-hidden />
      Add contact
    </Button>
  )

  return (
    <div className="flex flex-col gap-3">
      {data.length === 0 ? (
        <EmptyState
          title="No emergency contacts yet"
          description="When you trigger SOS in the Revvie app, these people are alerted with your location. Add at least one."
          action={addButton}
        />
      ) : (
        <SettingsGroup
          title="Emergency contacts"
          description="All of them are alerted with your live location when you trigger SOS in the Revvie app."
        >
          <ul className="divide-y divide-hairline">
            {data.map((c) => (
              <li
                key={c.id}
                className="flex min-h-16 items-center gap-3 px-4 py-3 sm:px-5"
              >
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="type-title-sm text-text-primary">{c.name}</span>
                    {c.isPrimary && (
                      <Badge tone="brand" size="sm">
                        Primary
                      </Badge>
                    )}
                  </p>
                  <p className="type-caption break-words text-text-secondary">
                    {[c.relationship, c.phone, c.email].filter(Boolean).join(' · ')}
                  </p>
                  {c.onRevvie !== undefined && (
                    <p className="type-caption text-text-muted">
                      {c.onRevvie
                        ? 'On Revvie: alerted in the app'
                        : c.email
                          ? 'Not on Revvie: emailed, and your phone offers to message them'
                          : 'Not on Revvie: your phone offers to message them. Add an email so they are emailed too.'}
                    </p>
                  )}
                </div>
                <RowActions
                  label={`Actions for ${c.name}`}
                  actions={[
                    {
                      label: 'Edit',
                      icon: PencilSimpleIcon,
                      onSelect: () => setEditing({ mode: 'edit', contact: c }),
                    },
                    ...(c.isPrimary
                      ? []
                      : [
                          {
                            label: 'Make primary',
                            icon: StarIcon,
                            onSelect: () => void makePrimary(c),
                          },
                        ]),
                    {
                      label: 'Remove',
                      icon: TrashIcon,
                      destructive: true,
                      separated: true,
                      onSelect: () => setRemoving(c),
                    },
                  ]}
                />
              </li>
            ))}
          </ul>
          <div className="px-4 py-3 sm:px-5">{addButton}</div>
        </SettingsGroup>
      )}

      <ContactDialog
        editing={editing}
        onClose={() => setEditing(null)}
        isFirst={data.length === 0}
      />

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        destructive
        title={`Remove ${removing?.name ?? 'this contact'}?`}
        description={
          removing?.isPrimary
            ? 'They will no longer be alerted when you trigger SOS. Your next contact becomes primary.'
            : 'They will no longer be alerted when you trigger SOS.'
        }
        confirmLabel="Remove contact"
        loading={deleting}
        onConfirm={handleRemove}
      />
    </div>
  )
}

type FormState = {
  name: string
  phone: string
  relationship: string
  email: string
  isPrimary: boolean
}
type FormErrors = Partial<Record<keyof FormState, string>>

function ContactDialog({
  editing,
  onClose,
  isFirst,
}: {
  editing: Editing
  onClose: () => void
  isFirst: boolean
}) {
  const open = editing !== null
  const contact = editing?.mode === 'edit' ? editing.contact : null
  const key = contact?.id ?? (open ? 'new' : 'closed')
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      {open && (
        <ContactForm key={key} contact={contact} onDone={onClose} isFirst={isFirst} />
      )}
    </Dialog>
  )
}

function ContactForm({
  contact,
  onDone,
  isFirst,
}: {
  contact: EmergencyContact | null
  onDone: () => void
  isFirst: boolean
}) {
  const [form, setForm] = useState<FormState>({
    name: contact?.name ?? '',
    phone: contact?.phone ?? '',
    relationship: contact?.relationship ?? '',
    email: contact?.email ?? '',
    isPrimary: contact?.isPrimary ?? isFirst,
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [create, { isLoading: creating }] = useCreateEmergencyContactMutation()
  const [update, { isLoading: updating }] = useUpdateEmergencyContactMutation()
  const busy = creating || updating

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
    setFormError(null)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = emergencyContactInputSchema.safeParse({
      name: form.name,
      phone: form.phone,
      relationship: form.relationship.trim() || undefined,
      email: form.email.trim(),
      isPrimary: form.isPrimary,
    })
    if (!parsed.success) {
      const next: FormErrors = {}
      for (const issue of parsed.error.issues) {
        const k = issue.path[0] as keyof FormState
        if (!next[k]) next[k] = issue.message
      }
      setErrors(next)
      return
    }
    const body: EmergencyContactInput = {
      ...parsed.data,
      // "" clears a saved email on update; omit it on create.
      email: parsed.data.email || (contact ? '' : undefined),
      relationship: parsed.data.relationship ?? (contact ? '' : undefined),
    }
    try {
      if (contact) {
        await update({ id: contact.id, data: body }).unwrap()
        toast.success('Contact updated')
      } else {
        await create(body).unwrap()
        toast.success(`${parsed.data.name} added`)
      }
      onDone()
    } catch (err) {
      setFormError(
        (err as { message?: string })?.message ?? "Couldn't save the contact. Try again.",
      )
    }
  }

  return (
    <DialogContent size="form">
      <DialogHeader>
        <DialogTitle className="type-headline">
          {contact ? 'Edit contact' : 'Add emergency contact'}
        </DialogTitle>
        <DialogDescription>
          Use a number they answer. People on Revvie get an alert in the app. Others are
          emailed if you add an address, and the app offers to message them from your
          phone.
        </DialogDescription>
      </DialogHeader>
      <form
        id="contact-form"
        onSubmit={submit}
        className="flex flex-col gap-4"
        noValidate
      >
        <FormField label="Name" error={errors.name}>
          <Input
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            maxLength={120}
            autoComplete="off"
          />
        </FormField>
        <FormField
          label="Phone"
          error={errors.phone}
          hint="Include the country code, e.g. +91."
        >
          <Input
            type="tel"
            inputMode="tel"
            value={form.phone}
            onChange={(e) => set('phone', e.target.value)}
            maxLength={30}
            autoComplete="off"
          />
        </FormField>
        <FormField label="Relationship" optional error={errors.relationship}>
          <Input
            value={form.relationship}
            onChange={(e) => set('relationship', e.target.value)}
            maxLength={60}
            placeholder="Partner, parent, riding buddy"
          />
        </FormField>
        <FormField label="Email" optional error={errors.email}>
          <Input
            type="email"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            maxLength={254}
            autoComplete="off"
          />
        </FormField>
        {!contact?.isPrimary && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 type-body-dense text-text-primary">
            <Checkbox
              checked={form.isPrimary}
              onCheckedChange={(v) => set('isPrimary', v === true)}
            />
            Make this my primary contact
          </label>
        )}
        {formError && (
          <p role="alert" className="type-body-dense text-error-text">
            {formError}
          </p>
        )}
      </form>
      <DialogFooter>
        <Button variant="secondary" onClick={onDone} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" form="contact-form" loading={busy} loadingText="Saving">
          {contact ? 'Save contact' : 'Add contact'}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
