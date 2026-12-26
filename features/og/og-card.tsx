import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Shared Open Graph card (1200x630) rendered with next/og.
 *
 * Satori cannot read WOFF2, so Chakra Petch 600/700 ship here as TTF (SIL OFL 1.1, licence in
 * ./assets/ChakraPetch-OFL.txt, from github.com/google/fonts). The photo is the licensed
 * home-hero image (public/photos, Unsplash License) cropped to 700x630, and the mark is the
 * Revvie R (c) XRide Labs. Colours are the dark Cockpit tokens (next/og cannot read CSS vars).
 */
export const OG_SIZE = { width: 1200, height: 630 } as const

const ASSETS = join(process.cwd(), 'features', 'og', 'assets')

// Token values from app/globals.css (default scheme), mirrored because Satori has no CSS vars.
const CANVAS = '#0D0D0F'
const INK = '#F4F4F6'
const INK_MUTED = '#A1A1AA'
const ACCENT_TEXT = '#FF4D5A'

async function asDataUrl(file: string, mime: string) {
  const buf = await readFile(join(ASSETS, file))
  return `data:${mime};base64,${buf.toString('base64')}`
}

export async function loadOgFonts() {
  const [bold, semibold] = await Promise.all([
    readFile(join(ASSETS, 'ChakraPetch-Bold.ttf')),
    readFile(join(ASSETS, 'ChakraPetch-SemiBold.ttf')),
  ])
  return [
    { name: 'Chakra Petch', data: bold, weight: 700 as const, style: 'normal' as const },
    {
      name: 'Chakra Petch',
      data: semibold,
      weight: 600 as const,
      style: 'normal' as const,
    },
  ]
}

export async function renderOgCard({
  kicker,
  title,
  subtitle,
}: {
  kicker: string
  title: string
  subtitle: string
}) {
  const [photo, mark] = await Promise.all([
    asDataUrl('og-photo.jpg', 'image/jpeg'),
    asDataUrl('logo-mark-144.png', 'image/png'),
  ])

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        position: 'relative',
        backgroundColor: CANVAS,
        fontFamily: 'Chakra Petch',
      }}
    >
      {/* Photo on the right 700px, faded into the canvas so the copy never sits on it. */}
      <img
        src={photo}
        width={700}
        height={630}
        alt=""
        style={{ position: 'absolute', top: 0, left: 500, width: 700, height: 630 }}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 500,
          width: 260,
          height: 630,
          display: 'flex',
          backgroundImage: `linear-gradient(to right, ${CANVAS}, rgba(13, 13, 15, 0))`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: 620,
          height: 630,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '60px 0 64px 72px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <img src={mark} width={52} height={52} alt="" style={{ borderRadius: 12 }} />
          <span
            style={{ fontSize: 38, fontWeight: 700, color: INK, letterSpacing: -0.4 }}
          >
            Revvie
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <span
            style={{
              fontSize: 20,
              fontWeight: 600,
              color: ACCENT_TEXT,
              letterSpacing: 2,
              textTransform: 'uppercase',
            }}
          >
            {kicker}
          </span>
          <span
            style={{
              fontSize: 72,
              fontWeight: 700,
              color: INK,
              lineHeight: 1.02,
              letterSpacing: -1.4,
            }}
          >
            {title}
          </span>
          <span
            style={{
              fontSize: 28,
              fontWeight: 600,
              color: INK_MUTED,
              lineHeight: 1.3,
              maxWidth: 430,
            }}
          >
            {subtitle}
          </span>
        </div>
      </div>
    </div>
  )
}
