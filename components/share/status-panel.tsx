import { SceneArt, type SceneArtName } from '@/components/patterns/scene-art'
import { cn } from '@/lib/utils'

/**
 * Full-page status block (not found, signed out, unavailable) for the public pages in this
 * area: one 3D object, an h1, a short explanation and real actions. Same text stack as the
 * shared EmptyState scene, but with a page-level heading.
 */
export function StatusPanel({
  art,
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  art: SceneArtName
  eyebrow?: string
  title: string
  description: React.ReactNode
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center text-center animate-rv-enter motion-reduce:animate-none',
        className,
      )}
    >
      <SceneArt name={art} size={144} priority />
      {eyebrow && <p className="mt-6 type-eyebrow">{eyebrow}</p>}
      <h1 className={cn('type-display-sm text-text-primary', eyebrow ? 'mt-2' : 'mt-6')}>
        {title}
      </h1>
      <p className="mt-2 max-w-[44ch] type-body text-text-secondary">{description}</p>
      {actions && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actions}
        </div>
      )}
    </div>
  )
}
