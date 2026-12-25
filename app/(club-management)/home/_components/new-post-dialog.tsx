'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FieldMessage, FormField } from '@/components/ui/form-field'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/components/ui/sonner'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useCreatePostMutation } from '@/features/feed/api'

const EXPIRY_OPTIONS = [
  { value: 'never', label: 'Never', hours: 0 },
  { value: '24h', label: 'After 24 hours', hours: 24 },
  { value: '3d', label: 'After 3 days', hours: 72 },
  { value: '7d', label: 'After 7 days', hours: 168 },
] as const

type ExpiryValue = (typeof EXPIRY_OPTIONS)[number]['value']

const MAX_LENGTH = 2000

interface NewPostDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The active club, when the viewer may announce to it. */
  announceClub: { id: string; name: string } | null
  onPublished?: () => void
}

/**
 * `POST /feed`. A plain post goes to the author's followers. A club announcement (club admins
 * only, checked again by the backend) is tagged to the club and the backend also mirrors it
 * into that club's Announcements chat in the app, so it is written as plain text: HTML would
 * show up as raw tags in chat.
 */
export function NewPostDialog({
  open,
  onOpenChange,
  announceClub,
  onPublished,
}: NewPostDialogProps) {
  const [content, setContent] = useState('')
  const [announce, setAnnounce] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [expiry, setExpiry] = useState<ExpiryValue>('never')
  const [error, setError] = useState<string | null>(null)
  const [createPost, { isLoading }] = useCreatePostMutation()

  const reset = () => {
    setContent('')
    setAnnounce(false)
    setPinned(false)
    setExpiry('never')
    setError(null)
  }

  const asAnnouncement = announce && !!announceClub

  const submit = async () => {
    const text = content.trim()
    if (!text) {
      setError('Write something first')
      return
    }
    const hours = EXPIRY_OPTIONS.find((o) => o.value === expiry)?.hours ?? 0
    try {
      await createPost({
        type: 'content',
        content: text,
        images: [],
        ...(asAnnouncement
          ? { clubId: announceClub.id, isAnnouncement: true, isPinned: pinned }
          : {}),
        expiresAt: hours ? new Date(Date.now() + hours * 3_600_000).toISOString() : null,
      }).unwrap()
      toast.success(asAnnouncement ? `Announcement posted to ${announceClub.name}` : 'Post published')
      reset()
      onOpenChange(false)
      onPublished?.()
    } catch (err) {
      const status = (err as { status?: number })?.status
      setError(
        status === 403
          ? `You can't announce to ${announceClub?.name ?? 'this club'}. Only club admins can.`
          : "Couldn't publish. Check your connection and try again.",
      )
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (isLoading) return
        if (!o) reset()
        onOpenChange(o)
      }}
    >
      <DialogContent size="form">
        <DialogHeader>
          <DialogTitle className="type-headline">
            {asAnnouncement ? 'New announcement' : 'New post'}
          </DialogTitle>
          <DialogDescription>
            {asAnnouncement
              ? `Shown to your followers and tagged to ${announceClub.name}. It is also posted in the club's Announcements chat in the app.`
              : 'Shown to you and the riders who follow you.'}
          </DialogDescription>
        </DialogHeader>

        <form
          id="new-post-form"
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
        >
          <FormField
            label={asAnnouncement ? 'Announcement' : 'Post'}
            error={error ?? undefined}
            hint={`${content.length.toLocaleString('en-IN')} / ${MAX_LENGTH.toLocaleString('en-IN')}`}
          >
            <Textarea
              value={content}
              onChange={(e) => {
                setContent(e.target.value)
                if (error) setError(null)
              }}
              rows={5}
              maxLength={MAX_LENGTH}
              placeholder={
                asAnnouncement
                  ? 'Ride times, meeting points, rule changes…'
                  : "What's happening on the road?"
              }
            />
          </FormField>

          {announceClub && (
            <div className="flex flex-col divide-y divide-hairline rounded-lg border border-border">
              <ToggleRow
                id="post-announce"
                label={`Announce to ${announceClub.name}`}
                description="Club admins only. Also posted in the club's Announcements chat."
                checked={announce}
                onCheckedChange={(v) => {
                  setAnnounce(v)
                  if (!v) setPinned(false)
                }}
              />
              {announce && (
                <ToggleRow
                  id="post-pin"
                  label="Mark as pinned"
                  description="Labels the post as pinned for members."
                  checked={pinned}
                  onCheckedChange={setPinned}
                />
              )}
            </div>
          )}

          <div className="flex flex-col gap-[7px]">
            <Label htmlFor="post-expiry">Disappears</Label>
            <Select value={expiry} onValueChange={(v) => setExpiry(v as ExpiryValue)}>
              <SelectTrigger
                id="post-expiry"
                className="w-full"
                aria-describedby="post-expiry-hint"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EXPIRY_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldMessage id="post-expiry-hint">Expired posts drop out of every feed.</FieldMessage>
          </div>
        </form>

        <DialogFooter>
          <Button
            variant="secondary"
            onClick={() => {
              reset()
              onOpenChange(false)
            }}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="new-post-form"
            loading={isLoading}
            loadingText="Publishing"
            disabled={!content.trim()}
          >
            {asAnnouncement ? 'Post announcement' : 'Publish'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
}: {
  id: string
  label: string
  description: string
  checked: boolean
  onCheckedChange: (v: boolean) => void
}) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 px-3.5 py-3">
      <div className="min-w-0">
        <label htmlFor={id} className="type-title-sm text-text-primary">
          {label}
        </label>
        <p id={`${id}-desc`} className="type-caption text-text-secondary">
          {description}
        </p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-describedby={`${id}-desc`}
      />
    </div>
  )
}
