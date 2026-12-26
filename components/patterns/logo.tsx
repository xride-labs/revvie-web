import Link from 'next/link'

import { cn } from '@/lib/utils'

/**
 * Revvie brand mark (the red "R" app icon, public/brand/logo-mark-*.webp, (c) Revvie) plus an
 * optional wordmark set in Chakra Petch. Never place the mark on a red tile or in a circle.
 * The admin-configured `branding.logoUrl` is NOT used here: the product mark is fixed.
 */
export interface LogoProps {
  /** mark = icon only; full = icon + "Revvie" wordmark (default). */
  variant?: 'mark' | 'full'
  /** Mark size in px (default 32). */
  size?: number
  /** Wrap in a link (e.g. "/" or "/home"). */
  href?: string
  /** Secondary line under the wordmark, e.g. "Club console". */
  caption?: string
  className?: string
  priority?: boolean
}

export function LogoMark({
  size = 32,
  className,
  priority,
}: {
  size?: number
  className?: string
  priority?: boolean
}) {
  const src =
    size <= 32
      ? '/brand/logo-mark-64.webp'
      : size <= 64
        ? '/brand/logo-mark-128.webp'
        : '/brand/logo-mark-256.webp'
  const src2x =
    size <= 32
      ? '/brand/logo-mark-128.webp'
      : size <= 64
        ? '/brand/logo-mark-256.webp'
        : '/brand/logo-mark-512.webp'
  return (
    <img
      src={src}
      srcSet={`${src} 1x, ${src2x} 2x`}
      width={size}
      height={size}
      alt=""
      aria-hidden
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={cn('shrink-0 rounded-[22%]', className)}
    />
  )
}

export function Logo({
  variant = 'full',
  size = 32,
  href,
  caption,
  className,
  priority,
}: LogoProps) {
  const body = (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} priority={priority} />
      {variant === 'full' && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg font-bold tracking-[-0.01em] text-text-primary">
            Revvie
          </span>
          {caption && (
            <span className="mt-1 type-caption text-text-muted">{caption}</span>
          )}
        </span>
      )}
      {variant === 'mark' && <span className="sr-only">Revvie</span>}
    </span>
  )
  if (!href) return body
  return (
    <Link
      href={href}
      aria-label={variant === 'mark' ? 'Revvie home' : undefined}
      className="inline-flex min-h-11 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
    >
      {body}
    </Link>
  )
}
