import type { Metadata } from 'next'

import { truncate } from './format'

/** OG/Twitter metadata for a share link. Image only when the entity really has one. */
export function shareMetadata({
  title,
  description,
  path,
  image,
  type = 'website',
}: {
  title: string
  description: string
  path: string
  image?: string | null
  type?: 'website' | 'profile'
}): Metadata {
  const desc = truncate(description)
  return {
    title: { absolute: title },
    description: desc,
    alternates: { canonical: path },
    openGraph: {
      title,
      description: desc,
      type,
      url: path,
      siteName: 'Revvie',
      ...(image ? { images: [{ url: image }] } : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description: desc,
      ...(image ? { images: [image] } : {}),
    },
  }
}
