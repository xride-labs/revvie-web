'use client'

import { useState } from 'react'

import { PageHeader } from '@/components/patterns'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { AccountTab } from './_components/account-tab'
import { NotificationsTab } from './_components/notifications-tab'
import { PrivacyTab } from './_components/privacy-tab'
import { SafetyTab } from './_components/safety-tab'

const TABS = [
  { value: 'privacy', label: 'Privacy' },
  { value: 'notifications', label: 'Notifications' },
  { value: 'safety', label: 'Safety' },
  { value: 'account', label: 'Account' },
] as const

type TabValue = (typeof TABS)[number]['value']

/**
 * Every control here reads and writes the backend (`/account/preferences`,
 * `/account/emergency-contacts`, `/users/me/export`, `DELETE /account/me`). Settings are the
 * same account-level settings the Revvie app uses.
 */
export default function ProfileSettingsPage() {
  const [tab, setTab] = useState<TabValue>('privacy')

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6">
      <PageHeader
        back={{ href: '/profile/me', label: 'Profile' }}
        title="Settings"
        description="Changes save as you make them and apply in the Revvie app too."
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as TabValue)}>
        <TabsList variant="line" aria-label="Settings sections" className="mb-5">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="privacy">
          <PrivacyTab />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationsTab />
        </TabsContent>
        <TabsContent value="safety">
          <SafetyTab />
        </TabsContent>
        <TabsContent value="account">
          <AccountTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
