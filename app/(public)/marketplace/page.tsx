import type { Metadata } from 'next'
import { cookies } from 'next/headers'

import { GatewayError } from '@/core/http/errors'
import { listListings } from '@/features/marketplace/server'

import { MarketplaceBrowser } from './_components/marketplace-browser'
import { BrowseError } from './_components/browse-error'
import { AREA_COOKIE, readAreaCookie } from './_lib/area'
import { categoryLabel, parseBrowseParams, toApiQuery } from './_lib/browse-params'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams
}): Promise<Metadata> {
  const params = parseBrowseParams(await searchParams)
  const category = categoryLabel(params.category)
  const title = category ? `${category} for sale` : 'Marketplace'
  const description = category
    ? `${category} listed by riders, clubs and brands on Revvie. Contact a seller by email, or sign in to make an offer.`
    : 'Motorcycles, parts and riding gear listed by riders, clubs and brands on Revvie. Contact a seller by email, or sign in to make an offer.'
  // Search, sort and page variants all point at the plain category URL.
  const canonical = params.category
    ? `/marketplace?category=${encodeURIComponent(params.category)}`
    : '/marketplace'

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title: `${title} · Revvie`, description, url: canonical, type: 'website' },
  }
}

export default async function MarketplacePage({ searchParams }: { searchParams: SearchParams }) {
  const remembered = readAreaCookie((await cookies()).get(AREA_COOKIE)?.value)
  const params = parseBrowseParams(await searchParams, remembered)

  let result: Awaited<ReturnType<typeof listListings>>
  try {
    result = await listListings(toApiQuery(params))
  } catch (error) {
    if (error instanceof GatewayError) {
      return <BrowseError params={params} error={error.serialize()} />
    }
    throw error
  }

  return (
    <MarketplaceBrowser
      listings={result.listings}
      total={result.pagination.total}
      params={params}
    />
  )
}
