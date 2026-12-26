import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { BetaSection } from '@/components/landing/beta-section'
import { ConsoleSection } from '@/components/landing/console-section'
import { HeroSection } from '@/components/landing/hero-section'
import { NowSection } from '@/components/landing/now-section'
import AboutPage from '@/app/(company)/about/page'
import ContactPage from '@/app/(company)/contact/page'
import type { ApkManifest } from '@/lib/apk-manifest'

const manifest: ApkManifest = {
  versionName: '1.1.44-b12',
  versionCode: 1012,
  url: 'https://downloads.example.com/revvie-1.1.44-b12-1012.apk',
  latestUrl: 'https://downloads.example.com/revvie-latest.apk',
  sizeBytes: 90177536,
  sha256: 'a'.repeat(64),
  builtAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
  commit: 'b'.repeat(40),
}

// Strings the old landing shipped that must never come back (05 §5, owner decisions 5 and 6).
const BANNED = [
  /Launching November 12/i,
  /November 12/i,
  /We're live/i,
  /No app yet/i,
  /Desert Eagles/i,
  /248/,
  /4\.2L/,
  /Order #1247/i,
  /Series A/i,
  /Seed/,
  /200M/i,
  /App Store/i,
  /Google Play/i,
  /Play Store/i,
]

function expectNoBannedCopy(container: HTMLElement) {
  const text = container.textContent ?? ''
  for (const pattern of BANNED) expect(text).not.toMatch(pattern)
}

describe('HeroSection', () => {
  it('offers the real APK and the build facts when the manifest is available', () => {
    const { container } = render(<HeroSection manifest={manifest} />)
    const download = screen.getByRole('link', { name: /download for android/i })
    expect(download).toHaveAttribute('href', manifest.url)
    expect(screen.getByRole('link', { name: /request an invite/i })).toHaveAttribute(
      'href',
      '/launch/interest',
    )
    expect(screen.getByText('Latest build')).toBeInTheDocument()
    expect(screen.getAllByText(/Version 1\.1\.44 \(build 12\)/).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /ride out together/i,
    )
    expectNoBannedCopy(container)
  })

  it('hides the download and the build fact when there is no manifest, keeping the invite', () => {
    render(<HeroSection manifest={null} />)
    expect(screen.queryByRole('link', { name: /download for android/i })).toBeNull()
    expect(screen.queryByText('Latest build')).toBeNull()
    expect(screen.getByRole('link', { name: /request an invite/i })).toBeInTheDocument()
  })
})

describe('ConsoleSection', () => {
  it('ends each audience in a real action', () => {
    render(<ConsoleSection />)
    expect(screen.getByRole('link', { name: /sign in to the console/i })).toHaveAttribute(
      'href',
      '/login',
    )
    expect(
      screen.getByRole('link', { name: /ask for a brand account/i }).getAttribute('href'),
    ).toMatch(/^mailto:hello@xride-labs\.in\?subject=/)
  })
})

describe('NowSection', () => {
  it('renders nothing when both teasers are empty or failed', () => {
    const { container } = render(
      <NowSection events={{ ok: false, items: [] }} listings={{ ok: true, items: [] }} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('shows only the column that has real data, linking to the public pages', () => {
    render(
      <NowSection
        events={{
          ok: true,
          items: [
            {
              id: 'evt1',
              title: 'Sunday breakfast run',
              scheduledAt: '2027-01-10T01:00:00.000Z',
              category: 'MEETUP',
              location: 'Bengaluru',
              club: { id: 'c1', name: 'Test Riders Club' },
            },
          ],
        }}
        listings={{ ok: false, items: [] }}
      />,
    )
    const link = screen.getByRole('link', { name: /sunday breakfast run/i })
    expect(link).toHaveAttribute('href', '/events/evt1')
    expect(within(link).getByText('Sun 10 Jan · 6:30 am IST')).toBeInTheDocument()
    expect(screen.queryByText(/latest in the marketplace/i)).toBeNull()
  })
})

describe('BetaSection', () => {
  it('replaces the investor pitch with an honest mailto and no funding claims', () => {
    const { container } = render(<BetaSection manifest={null} />)
    expect(
      screen.getByRole('link', { name: /talk to us/i }).getAttribute('href'),
    ).toMatch(/^mailto:hello@xride-labs\.in/)
    expect(screen.queryByRole('button', { name: /invest/i })).toBeNull()
    expectNoBannedCopy(container)
  })
})

describe('company pages', () => {
  it('About states the closed beta and has no fabricated numbers', () => {
    const { container } = render(<AboutPage />)
    expect(container.textContent).toMatch(/closed, invite-only beta on Android/i)
    expectNoBannedCopy(container)
  })

  it('Contact has only real channels: email topics, no dead social links, no password reset', () => {
    const { container } = render(<ContactPage />)
    const hrefs = Array.from(container.querySelectorAll('a')).map(
      (a) => a.getAttribute('href') ?? '',
    )
    expect(hrefs.some((h) => /instagram|twitter|youtube|x\.com/i.test(h))).toBe(false)
    expect(
      hrefs.filter((h) => h.startsWith('mailto:hello@xride-labs.in')).length,
    ).toBeGreaterThan(4)
    expect(container.textContent).not.toMatch(/forgot password/i)
    expectNoBannedCopy(container)
  })
})
