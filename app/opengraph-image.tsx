import { ImageResponse } from 'next/og'

import { loadOgFonts, OG_SIZE, renderOgCard } from '@/features/og/og-card'

export const alt =
  'Revvie: ride out together. The app for motorcycle clubs and group rides, in closed beta on Android.'
export const size = OG_SIZE
export const contentType = 'image/png'

/** Site-wide share card. Routes with their own image (club, listing share pages) override it. */
export default async function OpengraphImage() {
  const [fonts, card] = await Promise.all([
    loadOgFonts(),
    renderOgCard({
      kicker: 'Closed beta · Android',
      title: 'Ride out together.',
      subtitle: 'The app for motorcycle clubs and group rides.',
    }),
  ])
  return new ImageResponse(card, { ...OG_SIZE, fonts })
}
