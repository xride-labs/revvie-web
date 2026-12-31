'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { PageHeader, SectionHeader, describeError } from '@/components/patterns'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useCreateClubMutation } from '@/features/clubs/api'
import { createClubInputSchema } from '@/features/clubs/schemas'
import { useUploadClubImageMutation } from '@/features/media/api'
import type { PickedPlace } from '@/features/places/place'
import { PlacePicker } from '@/features/places/place-picker'

import { ClubsPage, RadioList, SettingRow } from '../_components/club-ui'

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

type JoinPolicy = 'OPEN' | 'APPLICATION' | 'INVITE_ONLY'
type Visibility = 'public' | 'private'

const JOIN_POLICY_OPTIONS: { value: JoinPolicy; label: string; description: string }[] = [
  { value: 'OPEN', label: 'Open', description: 'Riders join straight away.' },
  {
    value: 'APPLICATION',
    label: 'Application',
    description: 'Riders ask to join; you approve or reject each request.',
  },
  { value: 'INVITE_ONLY', label: 'Invite only', description: 'Nobody can ask to join.' },
]

/**
 * `/clubs/create`. One form (the old 3-step wizard hid the policy choices behind two
 * screens). Logo and cover are held locally and uploaded once the club exists, because the
 * media endpoint needs the club id.
 */
export default function CreateClubPage() {
  const router = useRouter()
  const [createClub, { isLoading: creating }] = useCreateClubMutation()
  const [uploadClubImage] = useUploadClubImageMutation()

  const [name, setName] = useState('')
  const [clubType, setClubType] = useState('')
  const [description, setDescription] = useState('')
  const [homeBase, setHomeBase] = useState<PickedPlace | null>(null)
  const [visibility, setVisibility] = useState<Visibility>('public')
  const [joinPolicy, setJoinPolicy] = useState<JoinPolicy>('APPLICATION')
  const [requiresLicense, setRequiresLicense] = useState(false)
  const [logo, setLogo] = useState<string | null>(null)
  const [cover, setCover] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [created, setCreated] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  // Stays busy once created, while the page moves on, so there is never a second club.
  const busy = creating || uploading || created

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setFormError(null)

    const parsed = createClubInputSchema.safeParse({
      name,
      description: description.trim() || undefined,
      location: homeBase?.label,
      latitude: homeBase?.lat,
      longitude: homeBase?.lng,
      clubType: clubType || undefined,
      isPublic: visibility === 'public',
      requiresLicense,
      joinPolicy,
    })
    if (!parsed.success || !homeBase) {
      const errors: Record<string, string> = {}
      for (const issue of parsed.error?.issues ?? []) {
        const key = String(issue.path[0] ?? 'form')
        errors[key] ??= issue.message
      }
      if (!homeBase) errors.homeBase = "Choose your club's home base"
      setFieldErrors(errors)
      // The fields sit well above the button: take the user to the first one missing.
      const first = (
        [
          ['name', 'club-name'],
          ['description', 'club-description'],
          ['homeBase', 'club-home-base'],
        ] as const
      ).find(([key]) => errors[key])
      if (first) document.getElementById(first[1])?.focus()
      return
    }
    setFieldErrors({})

    let clubId: string
    try {
      const { club } = await createClub(parsed.data).unwrap()
      clubId = club.id
      setCreated(true)
    } catch (err) {
      const info = describeError(err)
      setFormError(info.message ?? 'Check your connection and try again.')
      return
    }

    // Images: the club exists now, so a failed upload must not block the redirect.
    const failed: string[] = []
    setUploading(true)
    for (const [file, type, label] of [
      [logo, 'logo', 'logo'],
      [cover, 'cover', 'cover image'],
    ] as const) {
      if (!file) continue
      try {
        await uploadClubImage({ clubId, file, type }).unwrap()
      } catch {
        failed.push(label)
      }
    }
    setUploading(false)

    if (failed.length) {
      toast.warning('Club created', {
        description: `The ${failed.join(' and ')} did not upload. Add it from Manage, Settings.`,
      })
    } else {
      toast.success('Club created', { description: `${parsed.data.name} is ready.` })
    }
    router.push(`/clubs/${clubId}`)
  }

  return (
    <ClubsPage width="narrow">
      <PageHeader back={{ href: '/clubs', label: 'Clubs' }} title="Create a club" />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {formError && (
          <Alert variant="destructive" role="alert">
            <AlertTitle>Couldn&apos;t create the club</AlertTitle>
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        <Card padding="lg" className="gap-5">
          <SectionHeader title="About the club" as="h2" />
          <FormField label="Club name" id="club-name" error={fieldErrors.name}>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={200}
              autoComplete="off"
              required
            />
          </FormField>
          <FormField label="Type" optional>
            <Select value={clubType} onValueChange={setClubType}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a type" />
              </SelectTrigger>
              <SelectContent>
                {CLUB_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField
            label="Description"
            id="club-description"
            optional
            hint="What you ride, where, and who the club is for."
            error={fieldErrors.description}
          >
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              rows={4}
            />
          </FormField>
          <PlacePicker
            id="club-home-base"
            label="Home base"
            hint="Riders nearby find your club by it."
            value={homeBase}
            onChange={(next) => {
              setHomeBase(next)
              setFieldErrors(({ homeBase: _cleared, ...rest }) => rest)
            }}
            error={fieldErrors.homeBase}
            disabled={busy}
          />
        </Card>

        <Card padding="lg" className="gap-5">
          <SectionHeader
            title="Images"
            as="h2"
            description="Optional. You can change them later in Manage, Settings."
          />
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <ImageDropzone
              label="Logo"
              description="Square, up to 5 MB"
              aspectRatio="square"
              value={logo}
              onUpload={async (dataUrl) => setLogo(dataUrl)}
              onRemove={() => setLogo(null)}
              disabled={busy}
            />
            <ImageDropzone
              label="Cover image"
              description="Wide banner, up to 5 MB"
              aspectRatio="banner"
              value={cover}
              onUpload={async (dataUrl) => setCover(dataUrl)}
              onRemove={() => setCover(null)}
              disabled={busy}
            />
          </div>
        </Card>

        <Card padding="lg" className="gap-4">
          <SectionHeader title="Membership" as="h2" />
          <RadioList
            name="visibility"
            legend="Visibility"
            value={visibility}
            onChange={setVisibility}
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
          <RadioList
            name="joinPolicy"
            legend="How riders join"
            value={joinPolicy}
            onChange={setJoinPolicy}
            options={
              visibility === 'private'
                ? JOIN_POLICY_OPTIONS.map((o) =>
                    o.value === 'OPEN'
                      ? { ...o, description: 'Anyone can ask. A private club still reviews each request.' }
                      : o,
                  )
                : JOIN_POLICY_OPTIONS
            }
          />
          <SettingRow
            title="Require a riding licence"
            description="Shown to riders before they ask to join."
            htmlFor="requires-license"
          >
            <Switch
              id="requires-license"
              checked={requiresLicense}
              onCheckedChange={setRequiresLicense}
            />
          </SettingRow>
        </Card>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button asChild variant="secondary">
            <Link href="/clubs">Cancel</Link>
          </Button>
          <Button
            type="submit"
            loading={busy}
            loadingText={uploading ? 'Uploading images' : 'Creating club'}
          >
            Create club
          </Button>
        </div>
      </form>
    </ClubsPage>
  )
}
