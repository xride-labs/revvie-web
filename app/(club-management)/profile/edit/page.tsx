'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CameraIcon, ImageIcon } from '@phosphor-icons/react'

import { ErrorState, KeyValueList, PageHeader } from '@/components/patterns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import { Textarea } from '@/components/ui/textarea'
import { useAppDispatch } from '@/core/store/hooks'
import {
  useUploadProfileCoverMutation,
  useUploadProfileImageMutation,
} from '@/features/media/api'
import {
  useGetMyProfileQuery,
  useUpdateProfileMutation,
  userApiSlice,
} from '@/features/user/api'
import { USERNAME_PATTERN, updateProfileInputSchema } from '@/features/user/schemas'
import type { UserProfile } from '@/entities/user/model'
import { initials } from '@/shared/lib/initials'

import {
  ACCEPTED_IMAGE_TYPES,
  ImageUploadError,
  prepareImageForUpload,
} from '../_components/prepare-image'

interface FormState {
  name: string
  username: string
  bio: string
  location: string
}

type FieldErrors = Partial<Record<keyof FormState, string>>

const BIO_MAX = 500

export default function EditProfilePage() {
  const { data, error, isLoading, isFetching, refetch } = useGetMyProfileQuery()
  const user = data?.user

  if (isLoading) return <EditSkeleton />

  if (error || !user) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-6 md:px-6">
        <ErrorState
          variant="screen"
          what="load your profile"
          error={error}
          onRetry={refetch}
          retrying={isFetching}
        />
      </div>
    )
  }

  // Keyed by id so the form state is seeded once from the loaded profile.
  return <EditProfileForm key={user.id} user={user} />
}

function EditProfileForm({ user }: { user: UserProfile }) {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const [updateProfile, { isLoading: saving }] = useUpdateProfileMutation()
  const [form, setForm] = useState<FormState>({
    name: user.name ?? '',
    username: user.username ?? '',
    bio: user.bio ?? '',
    location: user.location ?? '',
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)

  const refreshProfileCaches = () => {
    dispatch(
      userApiSlice.util.invalidateTags([
        { type: 'Profile', id: 'ME' },
        { type: 'Profile', id: user.id },
      ]),
    )
  }

  const set = (key: keyof FormState) => (value: string) => {
    setForm({ ...form, [key]: value })
    if (errors[key]) setErrors({ ...errors, [key]: undefined })
    setFormError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    // The username is checked and sent only when it was edited.
    const edited = form.username !== (user.username ?? '')
    const username = form.username.trim()
    const usernameError = !edited
      ? undefined
      : !username
        ? 'Username is required'
        : USERNAME_PATTERN.test(username)
          ? undefined
          : '3 to 30 characters: lowercase letters, numbers and underscores only'
    const parsed = updateProfileInputSchema
      .pick({ name: true, bio: true, location: true })
      .safeParse({ name: form.name, bio: form.bio, location: form.location })
    if (!parsed.success || usernameError) {
      const next: FieldErrors = usernameError ? { username: usernameError } : {}
      for (const issue of parsed.error?.issues ?? []) {
        const key = issue.path[0] as keyof FormState
        if (!next[key]) {
          next[key] =
            key === 'name'
              ? 'Use 2 to 100 characters'
              : key === 'bio'
                ? `Keep it under ${BIO_MAX} characters`
                : 'Keep it under 200 characters'
        }
      }
      setErrors(next)
      return
    }
    try {
      await updateProfile({ ...parsed.data, ...(edited && { username }) }).unwrap()
      refreshProfileCaches()
      toast.success('Profile saved')
      router.push('/profile/me')
    } catch (err) {
      const e2 = err as { status?: number; message?: string }
      if (e2.status === 409) {
        setErrors({ username: 'That username is taken. Try another.' })
      } else {
        setFormError(e2.message ?? "Couldn't save your profile. Try again.")
      }
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 md:px-6">
      <PageHeader
        back={{ href: '/profile/me', label: 'Profile' }}
        title="Edit profile"
        description="This is what riders and club members see on your Revvie profile."
      />

      <div className="flex flex-col gap-5">
        <PhotoCard
          name={form.name || user.name}
          avatar={user.avatar}
          cover={user.coverImage}
          onUploaded={refreshProfileCaches}
        />

        <Card padding="lg">
          <CardHeader>
            <CardTitle className="type-headline">Details</CardTitle>
          </CardHeader>
          <form id="profile-form" onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <FormField label="Name" error={errors.name}>
              <Input
                value={form.name}
                onChange={(e) => set('name')(e.target.value)}
                autoComplete="name"
                maxLength={100}
                required
              />
            </FormField>
            <FormField
              label="Username"
              error={errors.username}
              hint="Shown as @username on your profile."
            >
              <Input
                value={form.username}
                onChange={(e) => set('username')(e.target.value)}
                autoComplete="username"
                maxLength={50}
                spellCheck={false}
              />
            </FormField>
            <FormField
              label="Bio"
              optional
              error={errors.bio}
              hint={`${form.bio.length} / ${BIO_MAX}`}
            >
              <Textarea
                value={form.bio}
                onChange={(e) => set('bio')(e.target.value)}
                rows={4}
                maxLength={BIO_MAX}
                placeholder="What you ride, where, and what your club is about."
              />
            </FormField>
            <FormField label="Location" optional error={errors.location} hint="Your city. Riders only see it if you share it (Settings, Privacy).">
              <Input
                value={form.location}
                onChange={(e) => set('location')(e.target.value)}
                autoComplete="address-level2"
                maxLength={200}
                placeholder="Bengaluru"
              />
            </FormField>
            {formError && (
              <p role="alert" className="type-body-dense text-error-text">
                {formError}
              </p>
            )}
          </form>
        </Card>

        <Card padding="lg">
          <CardHeader>
            <CardTitle className="type-headline">Sign-in</CardTitle>
            <CardDescription>Private to you. Your sign-in email can&apos;t be changed here.</CardDescription>
          </CardHeader>
          <KeyValueList items={[{ label: 'Email', value: user.email ?? null }]} columns={1} />
        </Card>

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button asChild variant="secondary">
            <Link href="/profile/me">Cancel</Link>
          </Button>
          <Button type="submit" form="profile-form" loading={saving} loadingText="Saving">
            Save changes
          </Button>
        </div>
      </div>
    </div>
  )
}

function PhotoCard({
  name,
  avatar,
  cover,
  onUploaded,
}: {
  name: string
  avatar: string | null
  cover: string | null
  onUploaded: () => void
}) {
  const avatarInput = useRef<HTMLInputElement>(null)
  const coverInput = useRef<HTMLInputElement>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [uploadAvatar, { isLoading: avatarBusy }] = useUploadProfileImageMutation()
  const [uploadCover, { isLoading: coverBusy }] = useUploadProfileCoverMutation()

  const handle = async (kind: 'avatar' | 'cover', file: File | undefined) => {
    if (!file) return
    try {
      const dataUrl = await prepareImageForUpload(file, kind === 'avatar' ? 1024 : 2000)
      const res =
        kind === 'avatar'
          ? await uploadAvatar(dataUrl).unwrap()
          : await uploadCover(dataUrl).unwrap()
      const url = res.imageUrl || res.media?.secureUrl || null
      if (kind === 'avatar') setAvatarPreview(url)
      else setCoverPreview(url)
      onUploaded()
      toast.success(kind === 'avatar' ? 'Profile photo updated' : 'Cover image updated')
    } catch (err) {
      const message =
        err instanceof ImageUploadError
          ? err.message
          : ((err as { message?: string })?.message ?? 'Check your connection and try again.')
      toast.error(kind === 'avatar' ? "Couldn't update your photo" : "Couldn't update your cover", {
        description: message,
      })
    } finally {
      if (kind === 'avatar' && avatarInput.current) avatarInput.current.value = ''
      if (kind === 'cover' && coverInput.current) coverInput.current.value = ''
    }
  }

  const shownAvatar = avatarPreview ?? avatar
  const shownCover = coverPreview ?? cover
  const accept = ACCEPTED_IMAGE_TYPES.join(',')

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="relative h-32 bg-elevated sm:h-40">
        {shownCover && (
          <img src={shownCover} alt="Your cover image" className="absolute inset-0 size-full object-cover" />
        )}
      </div>
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end">
        <Avatar className="-mt-14 size-24 shrink-0 ring-4 ring-surface">
          {shownAvatar && <AvatarImage src={shownAvatar} alt="Your profile photo" />}
          <AvatarFallback className="font-display text-2xl font-bold">{initials(name)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={avatarBusy}
              loadingText="Uploading"
              onClick={() => avatarInput.current?.click()}
            >
              <CameraIcon size={18} aria-hidden />
              Change photo
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={coverBusy}
              loadingText="Uploading"
              onClick={() => coverInput.current?.click()}
            >
              <ImageIcon size={18} aria-hidden />
              Change cover
            </Button>
          </div>
          <p className="type-caption text-text-muted">
            JPG, PNG or WebP. Large photos are resized before upload. Changes save straight away.
          </p>
        </div>
      </div>
      <input
        ref={avatarInput}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => void handle('avatar', e.target.files?.[0])}
      />
      <input
        ref={coverInput}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => void handle('cover', e.target.files?.[0])}
      />
    </Card>
  )
}

function EditSkeleton() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 md:px-6" aria-busy="true">
      <Skeleton className="mb-5 h-9 w-48 rounded-[8px]" />
      <Skeleton className="h-56 rounded-lg" />
      <Card padding="lg" className="mt-5">
        <SkeletonText lines={5} />
      </Card>
    </div>
  )
}
