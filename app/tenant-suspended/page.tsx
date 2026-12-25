import type { Metadata } from 'next'

import { TenantStatusScreen } from '../tenant-not-found/_components/tenant-status-screen'

export const metadata: Metadata = {
  title: 'Organisation unavailable',
  description: 'This Revvie club or brand page is not available right now.',
  robots: { index: false, follow: false },
}

export default function TenantSuspendedPage() {
  return (
    <TenantStatusScreen
      art="lock"
      eyebrow="Organisation address"
      title="This page is paused"
      description="This club or brand has been suspended or archived, so its Revvie page is not available. If it's yours, contact us to restore it."
    />
  )
}
