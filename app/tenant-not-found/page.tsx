import type { Metadata } from 'next'

import { TenantStatusScreen } from './_components/tenant-status-screen'

export const metadata: Metadata = {
  title: 'Organisation not found',
  description: 'There is no Revvie club or brand at this address.',
  robots: { index: false, follow: false },
}

export default function TenantNotFoundPage() {
  return (
    <TenantStatusScreen
      art="compass"
      eyebrow="Organisation address"
      title="Nothing rides here"
      description="There is no Revvie club or brand at this address. Check the spelling, or it may have been renamed or removed."
    />
  )
}
