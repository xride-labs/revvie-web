import { cn } from '@/lib/utils'

/**
 * Skeleton block (01 §4.8): bg-elevated, radius 12, pulse .45 <-> .8 over 1.2s, static under
 * reduced motion. Shape it like the real content; never use a full-page spinner instead.
 */
function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        'animate-rv-skeleton rounded-sm bg-elevated motion-reduce:animate-none motion-reduce:opacity-60',
        className,
      )}
      {...props}
    />
  )
}

/** A few text lines (16px, last line 60%). */
function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2', className)} aria-hidden>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          className={cn(
            'h-4 rounded-[8px]',
            i === lines - 1 && lines > 1 ? 'w-3/5' : 'w-full',
          )}
        />
      ))}
    </div>
  )
}

export { Skeleton, SkeletonText }
