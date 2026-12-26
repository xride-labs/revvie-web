'use client'

import * as React from 'react'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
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
import { Textarea } from '@/components/ui/textarea'
import { describeError } from '@/components/patterns'
import { useContactSellerMutation } from '@/features/marketplace/api'

/** Mirrors the backend `marketplaceContactSchema` so the API never has to reject the form. */
const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(100, 'Keep your name under 100 characters'),
  email: z.string().trim().email('Enter an email address the seller can reply to'),
  phone: z
    .string()
    .trim()
    .refine((v) => v === '' || (v.length >= 6 && v.length <= 20), 'Use 6 to 20 characters, or leave it empty'),
  message: z
    .string()
    .trim()
    .min(10, 'Write at least 10 characters')
    .max(2000, 'Keep the message under 2000 characters'),
})

type ContactForm = z.infer<typeof contactSchema>
type ContactErrors = Partial<Record<keyof ContactForm, string>>

/**
 * "Contact seller" is the backend's anonymous email relay (`POST /public/marketplace/:id/
 * contact`): the seller gets an email with reply-to set to the buyer, and their address is
 * never shown. No account needed. Rate-limited to 5 messages per 15 minutes per IP.
 */
export function ContactSellerDialog({
  open,
  onOpenChange,
  listingId,
  listingTitle,
  sellerName,
  defaults,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  listingId: string
  listingTitle: string
  sellerName: string
  defaults?: { name?: string | null; email?: string | null }
}) {
  const [contactSeller, { isLoading }] = useContactSellerMutation()
  const [form, setForm] = React.useState<ContactForm>({
    name: '',
    email: '',
    phone: '',
    message: '',
  })
  const [errors, setErrors] = React.useState<ContactErrors>({})

  // Prefill when opened from outside (the trigger lives in the parent).
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || defaults?.name || '',
        email: prev.email || defaults?.email || '',
      }))
      setErrors({})
    }
  }

  const set = (key: keyof ContactForm) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => setForm((prev) => ({ ...prev, [key]: event.target.value }))

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const parsed = contactSchema.safeParse(form)
    if (!parsed.success) {
      const next: ContactErrors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ContactForm
        next[key] ??= issue.message
      }
      setErrors(next)
      return
    }
    setErrors({})
    try {
      await contactSeller({
        listingId,
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone || undefined,
        message: parsed.data.message,
      }).unwrap()
      toast.success('Message sent', {
        description: `${sellerName} will reply to ${parsed.data.email}.`,
      })
      setForm((prev) => ({ ...prev, message: '' }))
      onOpenChange(false)
    } catch (error) {
      const { message, status } = describeError(error)
      toast.error("Couldn't send your message", {
        description:
          status === 429
            ? 'You have sent several messages in a short time. Try again in 15 minutes.'
            : (message ?? 'Check your connection and try again.'),
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="form">
        <DialogHeader>
          <DialogTitle>Contact the seller</DialogTitle>
          <DialogDescription>
            Your message is emailed to {sellerName}. They reply straight to your email address;
            neither address is shown on the listing.
          </DialogDescription>
        </DialogHeader>
        <form id="contact-seller-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Your name" error={errors.name}>
              <Input autoComplete="name" value={form.name} onChange={set('name')} maxLength={100} />
            </FormField>
            <FormField label="Your email" error={errors.email}>
              <Input
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={set('email')}
              />
            </FormField>
          </div>
          <FormField label="Phone" optional error={errors.phone}>
            <Input type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} maxLength={20} />
          </FormField>
          <FormField label="Message" error={errors.message} hint="At least 10 characters.">
            <Textarea
              rows={5}
              value={form.message}
              onChange={set('message')}
              maxLength={2000}
              placeholder={`Hi, is the ${listingTitle} still available?`}
            />
          </FormField>
        </form>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="contact-seller-form" loading={isLoading} loadingText="Sending">
            Send message
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
