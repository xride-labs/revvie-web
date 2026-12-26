'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

import { CopyButton } from '@/components/patterns/copy-button'
import { detectDevice, type Device } from '@/components/share/deep-link'
import { INVITE_REQUEST_HREF } from '@/config/site'

/**
 * One line of advice for the device the page is open on. Renders nothing on the server and on
 * Android (the download button is already the right action there).
 */
export function DeviceHint({ pageUrl }: { pageUrl: string }) {
  const [device, setDevice] = useState<Device | null>(null)

  useEffect(() => {
    // The user agent only exists in the browser; read it once after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDevice(detectDevice(navigator.userAgent, navigator.maxTouchPoints))
  }, [])

  if (device === 'ios') {
    return (
      <p role="note" className="type-body-dense text-text-secondary">
        You&apos;re on an iPhone or iPad. Revvie is Android only for now;{' '}
        <Link
          href={INVITE_REQUEST_HREF}
          className="text-brand-primary-text underline-offset-4 hover:underline"
        >
          request an invite
        </Link>{' '}
        and we&apos;ll let you know when there is an iPhone version.
      </p>
    )
  }

  if (device === 'desktop') {
    return (
      <div
        role="note"
        className="flex flex-wrap items-center gap-x-2 gap-y-1 type-body-dense text-text-secondary"
      >
        <span>On a computer? Open this page on your Android phone to install:</span>
        <span className="font-medium text-text-primary break-all">
          {pageUrl.replace(/^https?:\/\//, '')}
        </span>
        <CopyButton value={pageUrl} what="download page link" />
      </div>
    )
  }

  return null
}
