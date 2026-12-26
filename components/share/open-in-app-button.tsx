'use client'

import { useEffect, useState } from 'react'
import { ArrowSquareOutIcon } from '@phosphor-icons/react'

import { Button, type ButtonProps } from '@/components/ui/button'
import { DOWNLOAD_HREF } from '@/config/site'
import { androidIntentUrl, detectDevice, type ShareKind } from './deep-link'

/**
 * "Open in the Revvie app", rendered only on Android phones (the only platform the app runs
 * on). If the app is missing, Chrome falls back to the download page.
 */
export function OpenInAppButton({
  kind,
  id,
  label = 'Open in the app',
  ...props
}: { kind: ShareKind; id: string; label?: string } & Omit<
  ButtonProps,
  'asChild' | 'id'
>) {
  const [href, setHref] = useState<string | null>(null)

  useEffect(() => {
    if (detectDevice(navigator.userAgent, navigator.maxTouchPoints) !== 'android') return
    const fallback = new URL(DOWNLOAD_HREF, window.location.origin).toString()
    // Only knowable in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHref(androidIntentUrl(kind, id, fallback))
  }, [kind, id])

  if (!href) return null
  return (
    <Button asChild variant="secondary" {...props}>
      <a href={href}>
        <ArrowSquareOutIcon aria-hidden />
        {label}
      </a>
    </Button>
  )
}
