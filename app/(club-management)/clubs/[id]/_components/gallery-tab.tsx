import Link from 'next/link'

import { EmptyState, SectionHeader } from '@/components/patterns'
import { Button } from '@/components/ui/button'

/**
 * The club's photo gallery (`club.gallery`, user content). Uploads and removals live in
 * Manage, Settings, so there is one place that edits the gallery.
 */
export function GalleryTab({
  clubId,
  clubName,
  gallery,
  canEdit,
}: {
  clubId: string
  clubName: string
  gallery: string[]
  canEdit: boolean
}) {
  const editLink = canEdit ? (
    <Button asChild variant="secondary" size="sm">
      <Link href={`/clubs/${clubId}/manage?tab=settings`}>Edit gallery</Link>
    </Button>
  ) : null

  return (
    <section aria-labelledby="club-gallery-heading">
      <SectionHeader id="club-gallery-heading" title="Gallery" action={editLink} />
      {gallery.length === 0 ? (
        <EmptyState title="No photos yet" description="Club photos appear here once a manager adds them." />
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {gallery.map((url, i) => (
            <li key={`${url}-${i}`}>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="block overflow-hidden rounded-lg border border-border"
              >
                <img
                  src={url}
                  alt={`${clubName} photo ${i + 1}`}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-[240ms] ease-out hover:scale-[1.02] motion-reduce:transition-none"
                />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
