'use client'

import { useState } from 'react'
import { TrashIcon } from '@phosphor-icons/react'

import { ConfirmDialog, SectionHeader, describeError } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { ImageDropzone } from '@/components/ui/image-dropzone'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/components/ui/sonner'
import { Textarea } from '@/components/ui/textarea'
import { clubsApi } from '@/core/store/api/services'
import { useAppDispatch } from '@/core/store/hooks'
import type { ClubDetails } from '@/entities/club/model'
import { useUpdateClubMutation } from '@/features/clubs/api'
import { updateClubInputSchema } from '@/features/clubs/schemas'
import { useUploadClubGalleryMutation, useUploadClubImageMutation } from '@/features/media/api'
import type { PickedPlace } from '@/features/places/place'
import { PlacePicker } from '@/features/places/place-picker'
import { mapApiError } from '@/lib/errors'

import { RadioList, runWithToast } from '../../../_components/club-ui'

const CLUB_TYPES = [
  'Riding club',
  'Touring group',
  'Adventure club',
  'Racing team',
  'Vintage and classic',
  'Sport bikes',
  'Cruisers',
  'Off-road',
  'Women riders',
  'Other',
]

/**
 * Club profile (`PATCH /clubs/:id`), logo and cover (`POST /media/upload/club/:id`, saved
 * on upload) and the gallery. Join policy and licence rule live in the Join tab so the two
 * forms never overwrite each other.
 */
export function SettingsTab({ club }: { club: ClubDetails }) {
  return (
    <div className="flex flex-col gap-5">
      <ProfileForm key={`${club.id}-${club.updatedAt ?? ''}`} club={club} />
      <ImagesCard club={club} />
      <GalleryCard club={club} />
    </div>
  )
}

function ProfileForm({ club }: { club: ClubDetails }) {
  const initial = {
    name: club.name ?? '',
    description: club.description ?? '',
    // Older clubs have a name without coordinates; it is only sent back once changed.
    homeBase: (club.location
      ? {
          label: club.location,
          city: null,
          lat: club.latitude ?? 0,
          lng: club.longitude ?? 0,
        }
      : null) as PickedPlace | null,
    clubType: club.clubType ?? '',
    isPublic: club.isPublic,
  }
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [updateClub, { isLoading }] = useUpdateClubMutation()
  // A home base cleared but not replaced keeps the saved one.
  const moved =
    form.homeBase && JSON.stringify(form.homeBase) !== JSON.stringify(initial.homeBase)
      ? form.homeBase
      : null
  const dirty =
    !!moved ||
    JSON.stringify({ ...form, homeBase: null }) !==
      JSON.stringify({ ...initial, homeBase: null })
  const types = form.clubType && !CLUB_TYPES.includes(form.clubType) ? [form.clubType, ...CLUB_TYPES] : CLUB_TYPES

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      if (!(key in prev)) return prev
      const next = { ...prev }
      delete next[key as string]
      return next
    })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = updateClubInputSchema.safeParse({
      name: form.name,
      description: form.description.trim(),
      ...(moved && { location: moved.label, latitude: moved.lat, longitude: moved.lng }),
      clubType: form.clubType || undefined,
      isPublic: form.isPublic,
    })
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message
      setErrors(next)
      return
    }
    try {
      await updateClub({ clubId: club.id, data: parsed.data }).unwrap()
      toast.success('Club details saved')
    } catch (err) {
      const mapped = mapApiError(err)
      if (mapped.fieldErrors) setErrors(mapped.fieldErrors)
      toast.error("Couldn't save the club details", {
        description: describeError(err).message ?? mapped.message,
      })
    }
  }

  return (
    <Card padding="lg" className="gap-5">
      <SectionHeader title="Club details" as="h2" />
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <div className="grid gap-5 md:grid-cols-2">
          <FormField label="Name" error={errors.name}>
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={200} />
          </FormField>
          <FormField label="Type" optional>
            <Select value={form.clubType} onValueChange={(v) => set('clubType', v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a type" />
              </SelectTrigger>
              <SelectContent>
                {types.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>
        <FormField label="Description" optional error={errors.description}>
          <Textarea
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            maxLength={2000}
            rows={4}
          />
        </FormField>
        <PlacePicker
          id="club-settings-home-base"
          label="Home base"
          hint="Riders nearby find your club by it."
          value={form.homeBase}
          onChange={(next) => set('homeBase', next)}
          error={errors.location}
          disabled={isLoading}
        />
        <RadioList
          name="club-visibility"
          legend="Visibility"
          value={form.isPublic ? 'public' : 'private'}
          onChange={(v) => set('isPublic', v === 'public')}
          options={[
            {
              value: 'public',
              label: 'Public',
              description: 'Listed in Discover; anyone can see the club page.',
            },
            {
              value: 'private',
              label: 'Private',
              description: 'Hidden from Discover; only members see rides and activity.',
            },
          ]}
        />
        <div className="flex justify-end">
          <Button type="submit" loading={isLoading} disabled={!dirty}>
            Save details
          </Button>
        </div>
      </form>
    </Card>
  )
}

function ImagesCard({ club }: { club: ClubDetails }) {
  const dispatch = useAppDispatch()
  const [uploadImage] = useUploadClubImageMutation()

  const upload = async (file: string, type: 'logo' | 'cover') => {
    await runWithToast(() => uploadImage({ clubId: club.id, file, type }).unwrap(), {
      success: type === 'logo' ? 'Logo updated' : 'Cover image updated',
      error: type === 'logo' ? "Couldn't upload the logo" : "Couldn't upload the cover image",
    })
    // The media endpoint saves the URL on the club but lives on another API slice.
    dispatch(clubsApi.util.invalidateTags([{ type: 'Club', id: club.id }, { type: 'ClubList', id: 'MINE' }]))
  }

  return (
    <Card padding="lg" className="gap-5">
      <SectionHeader
        title="Logo and cover"
        as="h2"
        description="A new upload replaces the current image straight away."
      />
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <ImageDropzone
          label="Logo"
          description="Square, up to 5 MB"
          aspectRatio="square"
          value={club.image}
          onUpload={(dataUrl) => upload(dataUrl, 'logo')}
        />
        <ImageDropzone
          label="Cover image"
          description="Wide banner, up to 5 MB"
          aspectRatio="banner"
          value={club.coverImage}
          onUpload={(dataUrl) => upload(dataUrl, 'cover')}
        />
      </div>
    </Card>
  )
}

function GalleryCard({ club }: { club: ClubDetails }) {
  const dispatch = useAppDispatch()
  const [uploadGallery] = useUploadClubGalleryMutation()
  const [updateClub, updateState] = useUpdateClubMutation()
  const [removing, setRemoving] = useState<string | null>(null)
  const gallery = club.gallery ?? []

  const add = async (file: string) => {
    await runWithToast(() => uploadGallery({ clubId: club.id, file }).unwrap(), {
      success: 'Photo added',
      error: "Couldn't upload the photo",
    })
    dispatch(clubsApi.util.invalidateTags([{ type: 'Club', id: club.id }]))
  }

  return (
    <Card padding="lg" className="gap-5">
      <SectionHeader
        title="Gallery"
        as="h2"
        description="Shown on the club page and in the app."
      />
      {gallery.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {gallery.map((url, i) => (
            <li key={`${url}-${i}`} className="relative">
              <img
                src={url}
                alt={`Gallery photo ${i + 1}`}
                loading="lazy"
                className="aspect-[4/3] w-full rounded-sm bg-elevated object-cover"
              />
              <Button
                variant="secondary"
                size="icon-sm"
                className="absolute top-2 right-2"
                onClick={() => setRemoving(url)}
                aria-label={`Remove gallery photo ${i + 1}`}
              >
                <TrashIcon />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <ImageDropzone
        label="Add a photo"
        description="JPG, PNG or WebP, up to 5 MB"
        aspectRatio="video"
        onUpload={(dataUrl) => add(dataUrl)}
      />

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Remove this photo?"
        description="It disappears from the club gallery for everyone."
        confirmLabel="Remove photo"
        destructive
        loading={updateState.isLoading}
        onConfirm={async () => {
          if (!removing) return
          const ok = await runWithToast(
            () =>
              updateClub({
                clubId: club.id,
                data: { gallery: gallery.filter((u) => u !== removing) },
              }).unwrap(),
            { success: 'Photo removed', error: "Couldn't remove the photo" },
          )
          if (ok) setRemoving(null)
        }}
      />
    </Card>
  )
}
