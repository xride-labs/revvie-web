/**
 * The admin settings the backend actually enforces (backend `src/middlewares/appSettings.ts`).
 * Everything else on the settings record is stored but read by nothing, so it has no switch.
 */
import type { AdminSettings } from '@/entities/admin/model'

export type EnforcedSettingKey = keyof Pick<
  AdminSettings,
  'maintenanceMode' | 'marketplaceEnabled' | 'clubCreationEnabled'
>

export interface EnforcedSetting {
  key: EnforcedSettingKey
  label: string
  description: string
  /** Shown under the description while the setting is in its riskier state. */
  activeNote?: string
  /** The value that puts the platform in that state. */
  activeWhen: boolean
  /** Changing the setting to this value asks for confirmation first. */
  confirmWhen: boolean
  confirmTitle: string
  confirmDescription: string
  confirmLabel: string
  onToast: string
  offToast: string
}

export const ENFORCED_SETTINGS: readonly EnforcedSetting[] = [
  {
    key: 'maintenanceMode',
    label: 'Maintenance mode',
    description:
      'The API answers every request with “maintenance” (503) except for Admins and Co-admins. Sign-in, public pages, the admin API and payment webhooks keep working.',
    activeNote: 'On now: riders can’t use the app until you turn this off.',
    activeWhen: true,
    confirmWhen: true,
    confirmTitle: 'Turn on maintenance mode?',
    confirmDescription:
      'Riders, club managers and brand owners lose access to the app and the console straight away. Live rides stop syncing. Only Admins and Co-admins can still use the API.',
    confirmLabel: 'Turn on',
    onToast: 'Maintenance mode is on',
    offToast: 'Maintenance mode is off',
  },
  {
    key: 'marketplaceEnabled',
    label: 'Marketplace',
    description:
      'When off, the marketplace API and public listing pages refuse requests (403) for everyone except Admins and Co-admins.',
    activeNote: 'Off now: nobody can browse, post or message about listings.',
    activeWhen: false,
    confirmWhen: false,
    confirmTitle: 'Turn off the marketplace?',
    confirmDescription:
      'Riders can no longer browse, post or reply to listings, and shared listing links stop working until you turn it back on. Listings are kept.',
    confirmLabel: 'Turn off',
    onToast: 'Marketplace is on',
    offToast: 'Marketplace is off',
  },
  {
    key: 'clubCreationEnabled',
    label: 'Club creation',
    description:
      'When off, creating a new club is refused (403) for everyone except Admins and Co-admins. Existing clubs are not affected.',
    activeNote: 'Off now: riders can’t start new clubs.',
    activeWhen: false,
    confirmWhen: false,
    confirmTitle: 'Turn off club creation?',
    confirmDescription:
      'Riders and club managers can’t create new clubs until you turn it back on. Existing clubs keep working.',
    confirmLabel: 'Turn off',
    onToast: 'Club creation is on',
    offToast: 'Club creation is off',
  },
]
