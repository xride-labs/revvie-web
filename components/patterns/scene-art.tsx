import { cn } from '@/lib/utils'

/**
 * One licence-safe 3D object for a hero / empty / not-found / celebration / SOS scene
 * (01 §5, 05 §2). Rules this component enforces or documents:
 * - At most ONE per screen. Never in lists, rows, tiles, chips, stat cells, settings, nav,
 *   buttons, and NEVER in the admin.
 * - 256-only MIT assets are capped at 128px; CC0 assets with a 512 file go up to 220px.
 * - Decorative by default (alt="" + aria-hidden). Pass `alt` only when it carries meaning.
 * - Never put it inside a circle or tinted tile.
 * Assets and licences: public/3d/LICENSES.md.
 */

export const SCENE_ART_LARGE = [
  'medal',
  'gift',
  'compass',
  'fire',
  'rocket',
  'megaphone',
  'map-pin',
  'thumbs-up',
  'lock',
  'shield',
  'bell',
  'alarm-clock',
  'money-bag',
  'star',
  'heart',
  'camera',
  'key',
  'chart',
  'motorcycle',
] as const

export const SCENE_ART_SMALL = [
  'racing-car',
  'wrench',
  'fuel-pump',
  'chequered-flag',
  'first-place',
  'crown',
  'gem',
  'siren',
  'phone-call',
  'stopwatch',
  'map',
  'satellite',
  'ticket',
  'party',
  'sparkles',
  'gear',
  'package',
  'speech',
  'hourglass',
] as const

export type SceneArtName =
  (typeof SCENE_ART_LARGE)[number] | (typeof SCENE_ART_SMALL)[number]

/** Suggested art per empty-state subject (01 §5.2, unverified assets substituted). */
export const SCENE_ART_FOR = {
  rides: 'map-pin',
  events: 'ticket',
  messages: 'speech',
  notifications: 'bell',
  search: 'compass',
  notFound: 'compass',
  generic: 'compass',
  clubs: 'crown',
  members: 'medal',
  friends: 'heart',
  listings: 'package',
  expenses: 'money-bag',
  discounts: 'ticket',
  documents: 'lock',
  activity: 'chequered-flag',
  analytics: 'chart',
  safety: 'shield',
  camera: 'camera',
  offline: 'satellite',
  location: 'map-pin',
  bike: 'motorcycle',
  fuel: 'fuel-pump',
  reward: 'medal',
  celebration: 'party',
  download: 'rocket',
  sos: 'siren',
} as const satisfies Record<string, SceneArtName>

const LARGE = new Set<string>(SCENE_ART_LARGE)

export interface SceneArtProps {
  name: SceneArtName
  /** Rendered px. Default 136. Clamped to 220 (512 assets) or 128 (256-only assets). */
  size?: number
  /** Meaningful alt text; omit for decorative use. */
  alt?: string
  /** pop (default): 450ms intro then static. float: slow idle (hero only). pulse: SOS only. */
  motion?: 'pop' | 'float' | 'pulse' | 'none'
  /** Soft contact shadow under the object. */
  shadow?: boolean
  className?: string
  priority?: boolean
}

export function SceneArt({
  name,
  size = 136,
  alt,
  motion = 'pop',
  shadow = true,
  className,
  priority = false,
}: SceneArtProps) {
  const large = LARGE.has(name)
  const px = Math.min(size, large ? 220 : 128)
  const src1 = `/3d/${name}-256.webp`
  const srcSet = large ? `${src1} 1x, /3d/${name}-512.webp 2x` : undefined
  const decorative = !alt

  return (
    <span
      className={cn('relative inline-flex flex-col items-center', className)}
      style={{ width: px }}
      aria-hidden={decorative || undefined}
    >
      <img
        src={src1}
        srcSet={srcSet}
        width={px}
        height={px}
        alt={alt ?? ''}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        className={cn(
          'relative z-10 select-none motion-reduce:animate-none',
          motion === 'pop' && 'animate-rv-pop',
          motion === 'float' && 'animate-rv-float',
          motion === 'pulse' && 'animate-rv-pulse',
        )}
      />
      {shadow && (
        <span
          aria-hidden
          className="-mt-2 h-3 w-3/5 rounded-[50%]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgb(0 0 0 / 0.35), transparent 70%)',
          }}
        />
      )}
    </span>
  )
}
