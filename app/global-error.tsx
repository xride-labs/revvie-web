'use client'

import * as Sentry from '@sentry/nextjs'
import { useEffect, useState } from 'react'

const isProd = process.env.NODE_ENV === 'production'

type GlobalErrorProps = {
  error: Error & { digest?: string }
  reset: () => void
}

/**
 * Last-resort boundary: replaces the root layout, so globals.css and the fonts may not be
 * loaded. Uses inline styles with the dark Cockpit token values.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  const [eventId, setEventId] = useState<string | undefined>(undefined)
  useEffect(() => {
    if (isProd) {
      const id = Sentry.captureException(error)
      queueMicrotask(() => setEventId(id || undefined))
    }
  }, [error])
  const reference = error.digest ?? eventId

  return (
    <html lang="en" data-scheme="default" data-mode="dark">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          background: '#0D0D0F',
          color: '#F4F4F6',
          fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif",
        }}
      >
        <main role="alert" style={{ maxWidth: 420, padding: 24, textAlign: 'center' }}>
          <h1
            style={{
              fontFamily: "'Chakra Petch', system-ui, sans-serif",
              fontWeight: 700,
              fontSize: 24,
              lineHeight: '30px',
              margin: '0 0 8px',
            }}
          >
            Couldn&apos;t load Revvie
          </h1>
          <p
            style={{
              color: '#A1A1AA',
              fontSize: 14,
              lineHeight: '20px',
              margin: '0 0 20px',
            }}
          >
            Something went wrong on our side. Try again; if it keeps happening, send us
            the reference below.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              minHeight: 48,
              padding: '0 18px',
              borderRadius: 14,
              border: 0,
              background: '#E01222',
              color: '#FFFFFF',
              fontFamily: "'Chakra Petch', system-ui, sans-serif",
              fontWeight: 700,
              fontSize: 15,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
          {reference && (
            <p
              style={{
                color: '#8C8C94',
                fontSize: 12,
                marginTop: 16,
                fontFamily: 'ui-monospace, monospace',
              }}
            >
              Reference {reference}
            </p>
          )}
        </main>
      </body>
    </html>
  )
}
