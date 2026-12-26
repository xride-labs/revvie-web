import { PageHeader } from '@/components/patterns'

import { SellCta } from './sell-cta'

export function BrowseHeader() {
  return (
    <PageHeader
      eyebrow="Marketplace"
      title="Bikes, parts and riding gear"
      description="Listed by riders, clubs and brands on Revvie. Message a seller by email, or sign in to make an offer."
      actions={<SellCta />}
    />
  )
}

/** Shared page frame so the browse page, its loading state and its error state line up. */
export function BrowseFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {children}
    </div>
  )
}
