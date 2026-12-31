'use client'

import * as React from 'react'
import { CaretLeftIcon, CaretRightIcon, ImageIcon } from '@phosphor-icons/react'

import { ContentImage } from '@/components/patterns/content-image'
import { cn } from '@/lib/utils'

/**
 * Listing photos (user content, allowed by 01 §5.1). Main photo shown whole (contain) on the
 * elevated fill, previous/next controls over it, thumbnails underneath. Arrow keys move
 * between photos while focus is inside the gallery.
 */
export function ListingGallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = React.useState(0)
  const count = images.length
  const current = Math.min(index, Math.max(count - 1, 0))

  if (count === 0) {
    return (
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-lg border border-border bg-elevated text-text-muted">
        <ImageIcon size={32} aria-hidden />
        <p className="type-caption">The seller hasn&apos;t added photos</p>
      </div>
    )
  }

  const go = (next: number) => setIndex((next + count) % count)

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (count < 2) return
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      go(current - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      go(current + 1)
    }
  }

  const overlayButton =
    'absolute top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-photo-glass-border bg-photo-scrim-soft text-ink-on-photo transition-colors hover:bg-photo-scrim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary'

  return (
    <section
      aria-roledescription="carousel"
      aria-label={`Photos of ${title}`}
      onKeyDown={onKeyDown}
      className="flex flex-col gap-3"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-elevated">
        <ContentImage
          key={images[current]}
          src={images[current]}
          alt={`${title}, photo ${current + 1} of ${count}`}
          className="size-full object-contain"
          decoding="async"
          fallback={
            <div className="flex size-full flex-col items-center justify-center gap-2 text-text-muted">
              <ImageIcon size={32} aria-hidden />
              <p className="type-caption">This photo isn&apos;t available</p>
            </div>
          }
        />
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(current - 1)}
              aria-label="Previous photo"
              className={cn(overlayButton, 'left-3')}
            >
              <CaretLeftIcon size={20} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(current + 1)}
              aria-label="Next photo"
              className={cn(overlayButton, 'right-3')}
            >
              <CaretRightIcon size={20} aria-hidden />
            </button>
            <p
              aria-live="polite"
              className="absolute right-3 bottom-3 rounded-full bg-photo-scrim px-2.5 py-1 type-caption text-ink-on-photo tabular-nums"
            >
              {current + 1} / {count}
            </p>
          </>
        )}
      </div>

      {count > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Choose a photo">
          {images.map((src, i) => (
            <li key={`${src}-${i}`} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1} of ${count}`}
                aria-current={i === current ? 'true' : undefined}
                className={cn(
                  'block size-16 overflow-hidden rounded-sm border-2 bg-elevated transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
                  i === current ? 'border-brand-primary' : 'border-transparent hover:border-border-light',
                )}
              >
                <ContentImage
                  src={src}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover"
                  fallback={<ImageIcon size={20} aria-hidden className="m-auto text-text-muted" />}
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
