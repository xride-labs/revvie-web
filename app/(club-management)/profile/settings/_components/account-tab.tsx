'use client'

import { useState } from 'react'
import Link from 'next/link'
import { DownloadSimpleIcon, TrashIcon } from '@phosphor-icons/react'

import { ConfirmDialog, ErrorState } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/sonner'
import {
  useDeleteAccountMutation,
  useExportAccountDataMutation,
  useGetAccountPreferencesQuery,
} from '@/features/account/api'
import { SITE } from '@/config/site'
import { signOutAndReset } from '@/lib/sign-out'

import {
  RowsSkeleton,
  SelectRow,
  SettingsGroup,
  usePreferenceSaver,
} from './setting-rows'

const UNITS = [
  { value: 'metric', label: 'Kilometres' },
  { value: 'imperial', label: 'Miles' },
] as const

const CONFIRM_WORD = 'DELETE'

export function AccountTab() {
  return (
    <div className="flex flex-col gap-5">
      <UnitsGroup />
      <ExportGroup />
      <DeleteGroup />
    </div>
  )
}

function UnitsGroup() {
  const {
    data: prefs,
    error,
    isLoading,
    isFetching,
    refetch,
  } = useGetAccountPreferencesQuery()
  const save = usePreferenceSaver()
  if (isLoading) return <RowsSkeleton rows={1} />
  if (error || !prefs) {
    return (
      <ErrorState
        what="load your units"
        error={error}
        onRetry={refetch}
        retrying={isFetching}
      />
    )
  }
  return (
    <SettingsGroup title="Units">
      <SelectRow
        label="Distance"
        description="How distances are shown on Revvie profiles."
        value={prefs.units}
        options={UNITS}
        onValueChange={(v) => save({ units: v }, 'distance units')}
      />
    </SettingsGroup>
  )
}

function ExportGroup() {
  const [exportData, { isLoading }] = useExportAccountDataMutation()

  const download = async () => {
    try {
      const data = await exportData().unwrap()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `revvie-account-export-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast.success('Your data is downloading')
    } catch {
      toast.error("Couldn't export your data", { description: 'Try again in a minute.' })
    }
  }

  return (
    <SettingsGroup
      title="Your data"
      description="A JSON file with your profile, bikes, rides, club memberships, event tickets, expenses and emergency contacts. Other people's data and sign-in secrets are left out."
    >
      <div className="px-4 py-3 sm:px-5">
        <Button
          variant="secondary"
          size="sm"
          onClick={download}
          loading={isLoading}
          loadingText="Preparing file"
        >
          <DownloadSimpleIcon size={18} aria-hidden />
          Download my data
        </Button>
      </div>
    </SettingsGroup>
  )
}

function DeleteGroup() {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [deleteAccount, { isLoading }] = useDeleteAccountMutation()

  const handleDelete = async () => {
    if (typed !== CONFIRM_WORD) return
    try {
      await deleteAccount().unwrap()
      await signOutAndReset('/', 'Your account was deleted')
    } catch (err) {
      toast.error("Couldn't delete your account", {
        description:
          (err as { message?: string })?.message ??
          `Contact support at ${SITE.contactEmail}.`,
      })
    }
  }

  return (
    <SettingsGroup
      title="Delete account"
      description={
        <>
          Permanently removes your account, your rides, listings and posts, and clubs you
          own that have no other members. This can&apos;t be undone.{' '}
          <Link
            href="/delete-account"
            className="text-brand-primary-text underline underline-offset-4"
          >
            What is deleted and what stays
          </Link>
          .
        </>
      }
    >
      <div className="px-4 py-3 sm:px-5">
        <Button variant="destructive-soft" size="sm" onClick={() => setOpen(true)}>
          <TrashIcon size={18} aria-hidden />
          Delete my account
        </Button>
      </div>
      <ConfirmDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o)
          if (!o) setTyped('')
        }}
        destructive
        title="Delete your account?"
        description="Everything is removed for good, in the app too. Download your data first if you want a copy."
        confirmLabel="Delete forever"
        confirmDisabled={typed !== CONFIRM_WORD}
        loading={isLoading}
        onConfirm={handleDelete}
      >
        <FormField label={`Type ${CONFIRM_WORD} to confirm`}>
          <Input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </FormField>
      </ConfirmDialog>
    </SettingsGroup>
  )
}
