import type { Metadata } from 'next'

import { TenantStatusScreen } from '../tenant-not-found/_components/tenant-status-screen'

export const metadata: Metadata = {
  title: 'Could not open this page',
  description: 'Revvie could not check this address just now.',
  robots: { index: false, follow: false },
}

export default function TenantUnavailablePage() {
  return (
    <TenantStatusScreen
      art="compass"
      title="We couldn't open this page"
      description="Revvie didn't answer just now, so this address couldn't be checked. Try again in a moment."
      retry
    />
  )
}
