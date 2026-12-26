'use client'

import { useState } from 'react'
import Link from 'next/link'

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import { Switch } from '@/components/ui/switch'
import {
  ConfirmDialog,
  ErrorState,
  PageHeader,
  describeError,
} from '@/components/patterns'
import { useGetSettingsQuery, useUpdateSettingsMutation } from '@/features/admin/api'

import {
  ENFORCED_SETTINGS,
  type EnforcedSetting,
  type EnforcedSettingKey,
} from './_lib/settings'

/**
 * Platform switches (`GET/PATCH /admin/settings`, Admin only). Only settings the API actually
 * enforces are shown. The record holds more fields (notify*, defaultCurrency, timezone, site
 * name/URL/support email, SMTP, security), but nothing in the backend reads them, so a switch
 * for them would pretend to do something (G-A3). `allowRegistration` is also left out: its
 * gate only covers password sign-up, which is already disabled, so it blocks nothing.
 */
export default function AdminSettingsPage() {
  const settings = useGetSettingsQuery()
  const [update, updateState] = useUpdateSettingsMutation()
  const [confirming, setConfirming] = useState<{
    setting: EnforcedSetting
    next: boolean
  } | null>(null)
  const pendingKey = updateState.isLoading
    ? (Object.keys(updateState.originalArgs ?? {})[0] as EnforcedSettingKey | undefined)
    : undefined

  const save = async (setting: EnforcedSetting, next: boolean) => {
    try {
      await update({ [setting.key]: next }).unwrap()
      toast.success(next ? setting.onToast : setting.offToast)
      setConfirming(null)
    } catch (err) {
      toast.error(`Couldn’t change “${setting.label}”`, {
        description: describeError(err).message,
      })
      setConfirming(null)
    }
  }

  const request = (setting: EnforcedSetting, next: boolean) => {
    if (setting.confirmWhen === next) setConfirming({ setting, next })
    else void save(setting, next)
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Settings"
        description="Platform switches the API enforces. A change applies on each API server within 30 seconds."
      />

      {settings.isError ? (
        <ErrorState
          what="load settings"
          error={settings.error}
          onRetry={() => void settings.refetch()}
          retrying={settings.isFetching}
        />
      ) : (
        <Card padding="none" className="gap-0 overflow-hidden">
          <ul className="divide-y divide-hairline">
            {ENFORCED_SETTINGS.map((setting) => {
              const id = `setting-${setting.key}`
              const value = settings.data?.[setting.key]
              const busy = pendingKey === setting.key
              return (
                <li
                  key={setting.key}
                  className="flex items-start justify-between gap-4 px-4 py-4 sm:gap-6"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <label htmlFor={id} className="type-title text-text-primary">
                      {setting.label}
                    </label>
                    <p
                      id={`${id}-desc`}
                      className="max-w-prose type-body-dense text-text-secondary"
                    >
                      {setting.description}
                    </p>
                    {value !== undefined &&
                    setting.activeNote &&
                    value === setting.activeWhen ? (
                      <p className="type-body-dense text-warning-text">
                        {setting.activeNote}
                      </p>
                    ) : null}
                  </div>
                  {settings.isLoading || value === undefined ? (
                    <Skeleton className="mt-1 h-6 w-11 shrink-0 rounded-full" />
                  ) : (
                    <Switch
                      id={id}
                      aria-describedby={`${id}-desc`}
                      className="mt-1 shrink-0"
                      checked={value}
                      disabled={updateState.isLoading}
                      aria-busy={busy || undefined}
                      onCheckedChange={(next) => request(setting, next)}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      <p className="type-caption text-text-muted">
        The site name, web address and support email that emails use are edited under{' '}
        <Link
          href="/admin/branding"
          className="font-medium text-brand-primary-text underline-offset-4 hover:underline"
        >
          Branding
        </Link>
        .
      </p>

      <ConfirmDialog
        open={!!confirming}
        onOpenChange={(open) => {
          if (!open && !updateState.isLoading) setConfirming(null)
        }}
        title={confirming ? confirming.setting.confirmTitle : ''}
        description={confirming?.setting.confirmDescription}
        confirmLabel={confirming?.setting.confirmLabel}
        destructive
        loading={updateState.isLoading}
        onConfirm={() => confirming && save(confirming.setting, confirming.next)}
      />
    </div>
  )
}
