'use client'

import * as React from 'react'

import { describeError } from '@/components/patterns'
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
import { useMakeListingOfferMutation } from '@/features/offers/api'
import { makeOfferInputSchema } from '@/features/offers/schemas'

import { formatPrice } from '../../_lib/format'

/**
 * Make or change an offer (`POST /marketplace/:id/offers`). The backend keeps one offer per
 * buyer per listing, so sending again replaces the amount and marks it "updated" for the
 * seller. Only rendered for signed-in buyers on an active listing that accepts offers.
 */
export function OfferDialog({
  open,
  onOpenChange,
  listingId,
  askingPrice,
  currency,
  current,
  changing = !!current,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  listingId: string
  askingPrice: number
  currency: string
  /** The buyer's existing offer: its amount is filled in. */
  current?: { offeredPrice: number | null; message?: string | null } | null
  /** False once that offer was withdrawn or declined: what is sent now is a new one. */
  changing?: boolean
}) {
  const [makeOffer, { isLoading }] = useMakeListingOfferMutation()
  const [amount, setAmount] = React.useState('')
  const [message, setMessage] = React.useState('')
  const [errors, setErrors] = React.useState<{ amount?: string; message?: string }>({})

  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setAmount(current?.offeredPrice ? String(current.offeredPrice) : '')
      setMessage('')
      setErrors({})
    }
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const parsed = makeOfferInputSchema.safeParse({
      offeredPrice: amount === '' ? Number.NaN : Number(amount),
      message: message.trim() || undefined,
    })
    if (!parsed.success) {
      const next: typeof errors = {}
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'offeredPrice') next.amount ??= 'Enter an amount above zero'
        if (issue.path[0] === 'message') next.message ??= issue.message
      }
      setErrors(next)
      return
    }
    setErrors({})
    try {
      await makeOffer({
        listingId,
        offeredPrice: Math.round(parsed.data.offeredPrice),
        message: parsed.data.message,
      }).unwrap()
      toast.success(changing ? 'Offer updated' : 'Offer sent', {
        description: 'The seller can accept or decline it. You will see the answer here and in the app.',
      })
      onOpenChange(false)
    } catch (error) {
      toast.error("Couldn't send your offer", {
        description: describeError(error).message ?? 'Check your connection and try again.',
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="form">
        <DialogHeader>
          <DialogTitle>{changing ? 'Change your offer' : 'Make an offer'}</DialogTitle>
          <DialogDescription>
            Asking price {formatPrice(askingPrice, currency)}. The seller can accept or decline;
            nothing is charged through Revvie.
          </DialogDescription>
        </DialogHeader>
        <form id="offer-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
          <FormField label={`Your offer (${currency})`} error={errors.amount}>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={String(Math.round(askingPrice))}
              className="tabular-nums"
            />
          </FormField>
          <FormField label="Message to the seller" optional error={errors.message}>
            <Textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={1000}
              placeholder="When could you meet, how would you pay, any questions"
            />
          </FormField>
        </form>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="offer-form" loading={isLoading} loadingText="Sending">
            {changing ? 'Update offer' : 'Send offer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
