import Image from 'next/image'

import { cn } from '@/lib/utils'

/**
 * Licensed photography (public/photos/LICENSES.md). Allowed ONLY on: marketing home hero,
 * login / sign-up hero, download / launch hero, the rider "next ride" empty card. Everything
 * else uses token surfaces. User-generated images (covers, listings, avatars) are content and
 * do not go through this component.
 *
 * Text on a photo must sit on a scrim: `scrim="bottom"` (default gradient), "full" (body text
 * anywhere) or "soft" (large text / icons only).
 */
export const PHOTOS = {
  'welcome-ride': { width: 1600, height: 1067, alt: 'A rider on an open road' },
  'welcome-group': {
    width: 1600,
    height: 906,
    alt: 'A group of motorcycle riders on a road',
  },
  'welcome-friends': {
    width: 1600,
    height: 2400,
    alt: 'Two riders silhouetted against a sunset',
  },
  'welcome-explore': {
    width: 1600,
    height: 1067,
    alt: 'A mountain road with a motorcycle',
  },
  'next-ride-empty': { width: 640, height: 427, alt: 'A motorcycle on an empty road' },
} as const

export type PhotoName = keyof typeof PHOTOS

export function PhotoBackdrop({
  name,
  scrim = 'bottom',
  priority = false,
  sizes = '100vw',
  objectPosition = 'center',
  decorative = true,
  className,
  children,
}: {
  name: PhotoName
  scrim?: 'bottom' | 'full' | 'soft' | 'none'
  priority?: boolean
  sizes?: string
  objectPosition?: string
  decorative?: boolean
  className?: string
  children?: React.ReactNode
}) {
  const p = PHOTOS[name]
  const largest = p.width >= 1600 ? 1600 : 640
  return (
    <div className={cn('relative isolate overflow-hidden', className)}>
      <Image
        src={`/photos/${name}-${largest}.webp`}
        alt={decorative ? '' : p.alt}
        fill
        sizes={sizes}
        priority={priority}
        quality={70}
        className="-z-10 object-cover"
        style={{ objectPosition }}
      />
      {scrim === 'bottom' && (
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 -z-10 h-[70%]"
          style={{
            background: 'linear-gradient(to bottom, transparent, var(--rv-photo-scrim))',
          }}
        />
      )}
      {scrim === 'full' && (
        <div aria-hidden className="absolute inset-0 -z-10 bg-photo-scrim" />
      )}
      {scrim === 'soft' && (
        <div aria-hidden className="absolute inset-0 -z-10 bg-photo-scrim-soft" />
      )}
      {children && <div className="relative text-ink-on-photo">{children}</div>}
    </div>
  )
}
