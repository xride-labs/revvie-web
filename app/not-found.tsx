import type { Metadata } from 'next'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { Logo } from '@/components/patterns/logo'
import { SceneArt } from '@/components/patterns/scene-art'

export const metadata: Metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex h-16 items-center border-b border-border px-4 sm:px-6">
        <Logo href="/" />
      </header>
      <main
        id="main"
        className="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-16 text-center"
      >
        <SceneArt name="compass" size={160} />
        <div className="flex max-w-md flex-col gap-2">
          <p className="type-eyebrow">Page not found</p>
          <h1 className="type-display-lg text-text-primary">
            This road doesn&apos;t go anywhere
          </h1>
          <p className="type-body text-text-secondary">
            The page was moved or deleted, or the link has a typo.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button asChild>
            <Link href="/">Back to Revvie</Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href="/home">Open the console</Link>
          </Button>
        </div>
      </main>
    </div>
  )
}
