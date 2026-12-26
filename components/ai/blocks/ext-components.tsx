'use client'

import * as React from 'react'
import Link from 'next/link'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowSquareOutIcon,
  ArrowsClockwiseIcon,
  BellIcon,
  BellSlashIcon,
  CalendarBlankIcon,
  CameraIcon,
  CaretDownIcon,
  CaretRightIcon,
  CheckCircleIcon,
  CheckIcon,
  CreditCardIcon,
  DotsThreeIcon,
  DotsThreeVerticalIcon,
  DownloadSimpleIcon,
  EnvelopeSimpleIcon,
  EyeIcon,
  EyeSlashIcon,
  FolderIcon,
  GearIcon,
  HeartIcon,
  HouseIcon,
  ImageIcon,
  InfoIcon,
  ListIcon,
  LockIcon,
  LockOpenIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  MotorcycleIcon,
  PaperclipIcon,
  PaperPlaneTiltIcon,
  PathIcon,
  PauseIcon,
  PencilSimpleIcon,
  PhoneIcon,
  PlayIcon,
  PlusIcon,
  PrinterIcon,
  QuestionIcon,
  ShareNetworkIcon,
  ShoppingCartIcon,
  StarIcon,
  StopIcon,
  TagIcon,
  TrashIcon,
  UploadSimpleIcon,
  UserCircleIcon,
  UserIcon,
  UsersThreeIcon,
  WarningCircleIcon,
  WarningIcon,
  XIcon,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge as UiBadge } from '@/components/ui/badge'
import { Progress as UiProgress } from '@/components/ui/progress'
import {
  Table as UiTable,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CopyButton } from '@/components/patterns/copy-button'
import { cn } from '@/lib/utils'
import { ChatMarkdown } from '../chat-markdown'
import { navigateRoute, parseAction, type SurfaceAction } from './actions'
import { ChartBlock, type ChartKind } from './chart-block'
import { SafeImage } from './safe-image'
import {
  arr,
  asNumber,
  asText,
  asTone,
  isHttps,
  linkHost,
  objs,
  type Tone,
} from './values'

/** Everything a component renderer needs from the surface that hosts it. */
export interface ExtProps {
  comp: Record<string, unknown>
  renderChild: (id: string) => React.ReactNode
  /** Dispatches an action; the surface checks it can fire. */
  onAction: (action: SurfaceAction) => void
  /** True when this action can fire right now (newest message, or navigation with a web page). */
  canAct: (action: SurfaceAction | null) => boolean
}

// ── framing ─────────────────────────────────────────────────────────────────

/**
 * True inside a framed block. Frames nested in a frame drop their own border (01 §4.3: never a
 * box inside a box); the outer frame's hairlines and spacing separate them instead.
 */
export const InFrame = React.createContext(false)

export function Frame({
  children,
  className,
  flush = false,
  label,
}: {
  children: React.ReactNode
  className?: string
  /** No inner padding (tables, lists with edge-to-edge rows). */
  flush?: boolean
  label?: string
}) {
  const nested = React.useContext(InFrame)
  return (
    <InFrame.Provider value>
      <div
        data-slot="chat-frame"
        role={label ? 'group' : undefined}
        aria-label={label}
        className={cn(
          'flex min-w-0 flex-col',
          nested ? 'gap-2' : 'gap-3 rounded-lg border border-border bg-surface',
          !nested && !flush && 'p-3 sm:p-4',
          !nested && flush && 'overflow-hidden',
          className,
        )}
      >
        {children}
      </div>
    </InFrame.Provider>
  )
}

function BlockTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h4 className={cn('type-title-sm text-text-primary', className)}>{children}</h4>
}

/** Shown by list-like blocks that arrive with no usable rows, so the message never has a gap. */
function EmptyNote({ title }: { title?: string }) {
  return (
    <Frame>
      {title && <BlockTitle>{title}</BlockTitle>}
      <p className="type-caption text-text-muted">Nothing to show.</p>
    </Frame>
  )
}

const BADGE_TONE: Record<Tone, 'neutral' | 'info' | 'live' | 'warning' | 'danger'> = {
  neutral: 'neutral',
  info: 'info',
  success: 'live',
  warning: 'warning',
  danger: 'danger',
}

// ── actionable rows ─────────────────────────────────────────────────────────

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary'

/**
 * Wraps content in the right element for its action: a Link for a Revvie page, a new-tab anchor
 * (host shown) for an https link, a button for a reply. No usable action → plain content.
 */
export function Actionable({
  action,
  canAct,
  onAction,
  className,
  label,
  children,
}: {
  action: SurfaceAction | null
  canAct: (a: SurfaceAction | null) => boolean
  onAction: (a: SurfaceAction) => void
  className?: string
  /** Accessible name for the whole row/card. */
  label?: string
  children: React.ReactNode
}) {
  if (!action || !canAct(action)) return <div className={className}>{children}</div>
  const route = navigateRoute(action)
  const cls = cn(className, focusRing, 'text-left transition-colors')
  if (route)
    return (
      <Link href={route} className={cls} aria-label={label}>
        {children}
      </Link>
    )
  if (action.kind === 'openUrl')
    return (
      <a
        href={action.url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className={cls}
        aria-label={label ? `${label} (opens ${linkHost(action.url)} in a new tab)` : undefined}
      >
        {children}
      </a>
    )
  return (
    <button type="button" className={cn(cls, 'w-full')} onClick={() => onAction(action)} aria-label={label}>
      {children}
    </button>
  )
}

// ── components ──────────────────────────────────────────────────────────────

export function Markdown({ comp }: ExtProps) {
  return <ChatMarkdown dense>{asText(comp.text, 4000)}</ChatMarkdown>
}

const CALLOUT: Record<
  Tone,
  { variant: 'default' | 'info' | 'success' | 'warning' | 'destructive'; icon: PhosphorIcon; label: string }
> = {
  neutral: { variant: 'default', icon: InfoIcon, label: 'Note' },
  info: { variant: 'info', icon: InfoIcon, label: 'Info' },
  success: { variant: 'success', icon: CheckCircleIcon, label: 'Success' },
  warning: { variant: 'warning', icon: WarningIcon, label: 'Warning' },
  danger: { variant: 'destructive', icon: WarningCircleIcon, label: 'Important' },
}

export function Callout({ comp }: ExtProps) {
  const tone = asTone(comp.tone)
  const { variant, icon: Icon, label } = CALLOUT[tone]
  const title = asText(comp.title, 80)
  return (
    <Alert variant={variant} role="note" aria-label={title || label}>
      <Icon weight="fill" aria-hidden />
      {title && <AlertTitle>{title}</AlertTitle>}
      <AlertDescription className="whitespace-pre-wrap text-text-primary">
        {asText(comp.text)}
      </AlertDescription>
    </Alert>
  )
}

export function Badge({ comp }: ExtProps) {
  const text = asText(comp.text, 40)
  if (!text) return null
  return (
    <UiBadge tone={BADGE_TONE[asTone(comp.tone)]} className="max-w-full truncate">
      {text}
    </UiBadge>
  )
}

function deltaClass(delta: string) {
  if (delta.startsWith('-') || delta.startsWith('−')) return 'text-error-text'
  if (delta.startsWith('+')) return 'text-success-text'
  return 'text-text-secondary'
}

/** One metric. Inside a stat strip (a Row of Stats) it draws no frame of its own. */
export function StatBody({ comp }: { comp: Record<string, unknown> }) {
  const delta = asText(comp.delta, 30)
  const unit = asText(comp.unit, 16)
  const hint = asText(comp.hint, 80)
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="truncate type-label text-text-muted">{asText(comp.label, 40)}</p>
      <p className="flex flex-wrap items-baseline gap-x-1.5">
        <span className="type-metric text-text-primary">{asText(comp.value, 40)}</span>
        {unit && <span className="type-caption text-text-muted">{unit}</span>}
        {delta && (
          <span className={cn('font-display text-xs font-bold tabular-nums', deltaClass(delta))}>
            {delta}
          </span>
        )}
      </p>
      {hint && <p className="type-caption text-text-muted">{hint}</p>}
    </div>
  )
}

export function Stat({ comp }: ExtProps) {
  return (
    <Frame className="min-w-36 flex-1">
      <StatBody comp={comp} />
    </Frame>
  )
}

/** A row whose children are all Stats: one frame, hairlines between metrics (StatStrip pattern). */
export function StatStripRow({ stats }: { stats: Array<Record<string, unknown>> }) {
  const nested = React.useContext(InFrame)
  return (
    <div
      data-slot="chat-stat-strip"
      className={cn(
        // Cells grow to fill every row, so the 1px gaps (the hairlines) never leave an empty block.
        'flex flex-wrap gap-px overflow-hidden',
        nested ? 'bg-hairline' : 'rounded-lg border border-border bg-border',
      )}
    >
      {stats.map((s, i) => (
        <div key={i} className="min-w-[9rem] flex-1 basis-[9rem] bg-surface p-3">
          <StatBody comp={s} />
        </div>
      ))}
    </div>
  )
}

export function KeyValue({ comp }: ExtProps) {
  const items = objs(comp.items, 24)
  const title = asText(comp.title, 80)
  if (!items.length) return <EmptyNote title={title || undefined} />
  return (
    <Frame label={title || 'Details'}>
      {title && <BlockTitle>{title}</BlockTitle>}
      <dl className="flex flex-col divide-y divide-hairline">
        {items.map((it, i) => (
          <div key={i} className="flex items-baseline justify-between gap-4 py-2 first:pt-0 last:pb-0">
            <dt className="min-w-0 type-body-dense text-text-secondary">{asText(it.label, 60)}</dt>
            <dd className="min-w-0 text-right type-body-dense font-medium tabular-nums text-text-primary">
              {asText(it.value, 120) || '—'}
            </dd>
          </div>
        ))}
      </dl>
    </Frame>
  )
}

export function Table({ comp }: ExtProps) {
  const columns = objs(comp.columns, 8)
    .filter((c) => typeof c.key === 'string')
    .map((c) => ({
      key: c.key as string,
      label: asText(c.label, 30),
      numeric: c.align === 'end',
    }))
  const rows = objs(comp.rows, 50)
  const title = asText(comp.title, 80)
  const caption = asText(comp.caption, 120)
  if (!columns.length || !rows.length) return <EmptyNote title={title || undefined} />
  return (
    <Frame flush label={title || 'Table'}>
      {title && <BlockTitle className="px-3 pt-3 sm:px-4">{title}</BlockTitle>}
      <UiTable>
        {caption && <TableCaption className="mb-3 px-3 text-left">{caption}</TableCaption>}
        <TableHeader>
          <TableRow>
            {columns.map((c) => (
              <TableHead key={c.key} numeric={c.numeric} scope="col">
                {c.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={i}>
              {columns.map((c) => {
                const v = asText(r[c.key], 120)
                return (
                  <TableCell key={c.key} numeric={c.numeric} className="whitespace-normal">
                    {v === '' ? '—' : v}
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </UiTable>
    </Frame>
  )
}

export function Chart({ comp }: ExtProps) {
  const kind = (['bar', 'line', 'area', 'pie'].includes(String(comp.kind)) ? comp.kind : 'bar') as ChartKind
  const series = objs(comp.series, 4).map((s) => ({ name: s.name, values: s.values }))
  return (
    <Frame label={asText(comp.title, 80) || 'Chart'}>
      <ChartBlock
        kind={kind}
        title={asText(comp.title, 80) || undefined}
        unit={asText(comp.unit, 16) || undefined}
        labels={arr(comp.labels, 24)}
        series={series}
      />
    </Frame>
  )
}

export function ItemList({ comp, onAction, canAct }: ExtProps) {
  const items = objs(comp.items, 24)
  const title = asText(comp.title, 80)
  if (!items.length) return <EmptyNote title={title || undefined} />
  const ordered = !!comp.ordered
  const List = ordered ? 'ol' : 'ul'
  return (
    <Frame flush label={title || 'List'}>
      {title && <BlockTitle className="px-3 pt-3 sm:px-4">{title}</BlockTitle>}
      <List className="flex flex-col divide-y divide-hairline">
        {items.map((it, i) => {
          const action = parseAction(it.action)
          const rank = asNumber(it.rank, ordered ? i + 1 : 0)
          const live = !!action && canAct(action)
          const itemTitle = asText(it.title, 80)
          const subtitle = asText(it.subtitle, 120)
          const trailing = asText(it.trailing, 40)
          const badge = asText(it.badge, 24)
          return (
            <li key={i}>
              <Actionable
                action={action}
                canAct={canAct}
                onAction={onAction}
                className={cn(
                  'flex min-h-12 w-full items-center gap-3 px-3 py-2.5 sm:px-4',
                  live && 'hover:bg-elevated',
                )}
              >
                {rank > 0 && (
                  <span
                    className={cn(
                      'w-6 shrink-0 text-right type-metric-sm',
                      rank <= 3 ? 'text-brand-primary-text' : 'text-text-muted',
                    )}
                  >
                    {rank}
                  </span>
                )}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="type-title-sm text-text-primary">{itemTitle}</span>
                  {subtitle && <span className="type-caption text-text-secondary">{subtitle}</span>}
                </span>
                {badge && (
                  <UiBadge tone={BADGE_TONE[asTone(it.tone)]} size="sm">
                    {badge}
                  </UiBadge>
                )}
                {trailing && (
                  <span className="shrink-0 type-metric-sm text-text-primary">{trailing}</span>
                )}
                {live && (
                  <CaretRightIcon size={16} aria-hidden className="shrink-0 text-text-muted" />
                )}
              </Actionable>
            </li>
          )
        })}
      </List>
    </Frame>
  )
}

const STEP_STATUS = { done: 'Done', current: 'Current', upcoming: 'Upcoming' } as const

export function Steps({ comp }: ExtProps) {
  const items = objs(comp.items, 24)
  const title = asText(comp.title, 80)
  if (!items.length) return <EmptyNote title={title || undefined} />
  return (
    <Frame label={title || 'Steps'}>
      {title && <BlockTitle>{title}</BlockTitle>}
      <ol className="flex flex-col">
        {items.map((it, i) => {
          const status = it.status === 'done' || it.status === 'current' ? it.status : 'upcoming'
          const last = i === items.length - 1
          const time = asText(it.time, 40)
          const detail = asText(it.detail, 240)
          return (
            <li key={i} className="flex gap-3">
              <span aria-hidden className="flex w-3 shrink-0 flex-col items-center">
                <span
                  className={cn(
                    'mt-1.5 size-3 shrink-0 rounded-full border-2',
                    status === 'done' && 'border-live bg-live',
                    status === 'current' && 'border-brand-primary bg-brand-primary',
                    status === 'upcoming' && 'border-border-light bg-transparent',
                  )}
                />
                {!last && <span className="my-1 w-0.5 flex-1 bg-border" />}
              </span>
              <div className={cn('flex min-w-0 flex-1 flex-col', !last && 'pb-3')}>
                <p
                  className={cn(
                    'type-title-sm',
                    status === 'upcoming' ? 'text-text-secondary' : 'text-text-primary',
                  )}
                >
                  {time && (
                    <span className="mr-2 font-sans font-normal tabular-nums text-text-muted">
                      {time}
                    </span>
                  )}
                  {asText(it.title, 80)}
                  <span className="sr-only">, {STEP_STATUS[status]}</span>
                </p>
                {detail && <p className="type-caption text-text-secondary">{detail}</p>}
              </div>
            </li>
          )
        })}
      </ol>
    </Frame>
  )
}

export function Progress({ comp }: ExtProps) {
  const max = Math.max(1, asNumber(comp.max, 100))
  const value = Math.min(max, Math.max(0, asNumber(comp.value, 0)))
  const pct = Math.round((value / max) * 100)
  const unit = asText(comp.unit, 16)
  const label = asText(comp.label, 60)
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="type-body-dense text-text-secondary">{label}</span>
        <span className="type-metric-sm text-text-primary">
          {value.toLocaleString('en-IN')}
          {unit ? ` ${unit}` : ''} / {max.toLocaleString('en-IN')}
        </span>
      </div>
      <UiProgress value={pct} aria-label={label || 'Progress'} />
    </div>
  )
}

export function Code({ comp }: ExtProps) {
  const lang = asText(comp.language, 20)
  const text = asText(comp.text, 4000)
  return (
    <div className="overflow-hidden rounded-sm border border-border bg-elevated">
      <div className="flex min-h-11 items-center justify-between gap-2 border-b border-hairline pl-3">
        <span className="type-caption text-text-muted">{lang || 'Code'}</span>
        <CopyButton value={text} what="code" />
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-5 text-text-primary">
        <code>{text}</code>
      </pre>
    </div>
  )
}

export function Place({ comp }: ExtProps) {
  const name = asText(comp.name, 80)
  const address = asText(comp.address, 160)
  const lat = comp.lat
  const lng = comp.lng
  const hasCoords =
    typeof lat === 'number' && typeof lng === 'number' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
  const query = hasCoords
    ? `${lat},${lng}`
    : encodeURIComponent([name, address].filter(Boolean).join(', '))
  if (!query) return null
  return (
    <a
      href={`https://www.google.com/maps/search/?api=1&query=${query}`}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className={cn(
        'flex min-h-12 items-center gap-3 rounded-lg border border-border bg-surface p-3 transition-colors hover:border-border-light',
        focusRing,
      )}
    >
      <MapPinIcon size={22} weight="fill" aria-hidden className="shrink-0 text-brand-primary" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="type-title-sm text-text-primary">{name || 'Location'}</span>
        {address && <span className="type-caption text-text-secondary">{address}</span>}
        {hasCoords && (
          <span className="type-caption tabular-nums text-text-muted">
            {(lat as number).toFixed(4)}, {(lng as number).toFixed(4)}
          </span>
        )}
      </span>
      <span className="flex shrink-0 items-center gap-1 font-display text-[13px] font-bold text-brand-primary-text">
        Open in Maps
        <ArrowSquareOutIcon size={16} aria-hidden />
        <span className="sr-only">(google.com, new tab)</span>
      </span>
    </a>
  )
}

const KIND_ICON: Record<string, PhosphorIcon> = {
  ride: PathIcon,
  event: CalendarBlankIcon,
  club: UsersThreeIcon,
  listing: TagIcon,
  bike: MotorcycleIcon,
  person: UserIcon,
}

const KIND_LABEL: Record<string, string> = {
  ride: 'Ride',
  event: 'Event',
  club: 'Club',
  listing: 'Listing',
  bike: 'Bike',
  person: 'Rider',
}

export function Entity({ comp, onAction, canAct }: ExtProps) {
  const action = parseAction(comp.action)
  const live = !!action && canAct(action)
  const meta = objs(comp.meta, 6)
  const kind = String(comp.kind)
  const KindIcon = KIND_ICON[kind] ?? InfoIcon
  const title = asText(comp.title, 80)
  const subtitle = asText(comp.subtitle, 120)
  const badge = asText(comp.badge, 24)
  return (
    <Actionable
      action={action}
      canAct={canAct}
      onAction={onAction}
      label={`${KIND_LABEL[kind] ?? 'Item'}: ${title}`}
      className={cn(
        'flex w-full items-start gap-3 rounded-lg border border-border bg-surface p-3',
        live && 'hover:border-border-light',
      )}
    >
      {isHttps(comp.imageUrl) ? (
        <SafeImage src={comp.imageUrl} alt="" className="size-14 shrink-0 rounded-sm" />
      ) : (
        <KindIcon size={24} aria-hidden className="mt-0.5 shrink-0 text-text-secondary" />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="type-title-sm text-text-primary">{title}</span>
          {badge && (
            <UiBadge tone={BADGE_TONE[asTone(comp.tone)]} size="sm">
              {badge}
            </UiBadge>
          )}
        </span>
        {subtitle && <span className="type-caption text-text-secondary">{subtitle}</span>}
        {meta.length > 0 && (
          <span className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
            {meta.map((m, i) => (
              <span key={i} className="flex flex-col">
                <span className="type-caption text-text-muted">{asText(m.label, 30)}</span>
                <span className="type-body-dense tabular-nums text-text-primary">
                  {asText(m.value, 60) || '—'}
                </span>
              </span>
            ))}
          </span>
        )}
      </span>
      {live && <CaretRightIcon size={16} aria-hidden className="mt-1 shrink-0 text-text-muted" />}
    </Actionable>
  )
}

export function Accordion({ comp, renderChild }: ExtProps) {
  const items = objs(comp.items, 12)
  if (!items.length) return null
  return (
    <Frame flush>
      <div className="flex flex-col divide-y divide-hairline">
        {items.map((it, i) => (
          <details key={i} open={items.length === 1} className="group">
            <summary
              className={cn(
                'flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 type-title-sm text-text-primary hover:bg-elevated sm:px-4 [&::-webkit-details-marker]:hidden',
                focusRing,
              )}
            >
              {asText(it.title, 80)}
              <CaretDownIcon
                size={16}
                aria-hidden
                className="shrink-0 text-text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <div className="px-3 pb-3 sm:px-4">{renderChild(String(it.child))}</div>
          </details>
        ))}
      </div>
    </Frame>
  )
}

export function Carousel({ comp, renderChild }: ExtProps) {
  const kids = arr(comp.children, 12)
  if (!kids.length) return null
  return (
    <div
      role="region"
      aria-label="Carousel"
      tabIndex={0}
      className={cn('-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-1', focusRing)}
    >
      {kids.map((k, i) => (
        <div
          key={i}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} of ${kids.length}`}
          className="w-[17rem] max-w-[85%] shrink-0 snap-start"
        >
          {renderChild(String(k))}
        </div>
      ))}
    </div>
  )
}

/** A2UI basic icon names → Phosphor. Unknown names render nothing. */
const ICON_MAP: Record<string, PhosphorIcon> = {
  accountCircle: UserCircleIcon,
  add: PlusIcon,
  arrowBack: ArrowLeftIcon,
  arrowForward: ArrowRightIcon,
  attachFile: PaperclipIcon,
  calendarToday: CalendarBlankIcon,
  call: PhoneIcon,
  camera: CameraIcon,
  check: CheckIcon,
  close: XIcon,
  delete: TrashIcon,
  download: DownloadSimpleIcon,
  edit: PencilSimpleIcon,
  event: CalendarBlankIcon,
  error: WarningCircleIcon,
  favorite: HeartIcon,
  folder: FolderIcon,
  help: QuestionIcon,
  home: HouseIcon,
  info: InfoIcon,
  locationOn: MapPinIcon,
  lock: LockIcon,
  lockOpen: LockOpenIcon,
  mail: EnvelopeSimpleIcon,
  menu: ListIcon,
  moreVert: DotsThreeVerticalIcon,
  moreHoriz: DotsThreeIcon,
  notifications: BellIcon,
  notificationsOff: BellSlashIcon,
  payment: CreditCardIcon,
  person: UserIcon,
  phone: PhoneIcon,
  photo: ImageIcon,
  play: PlayIcon,
  pause: PauseIcon,
  print: PrinterIcon,
  refresh: ArrowsClockwiseIcon,
  search: MagnifyingGlassIcon,
  send: PaperPlaneTiltIcon,
  settings: GearIcon,
  share: ShareNetworkIcon,
  shoppingCart: ShoppingCartIcon,
  star: StarIcon,
  upload: UploadSimpleIcon,
  visibility: EyeIcon,
  visibilityOff: EyeSlashIcon,
  warning: WarningIcon,
  stop: StopIcon,
}

export function Icon({ comp }: ExtProps) {
  const I = typeof comp.name === 'string' ? ICON_MAP[comp.name] : undefined
  return I ? <I size={20} aria-hidden className="text-text-secondary" /> : null
}

export function MediaLink({ comp }: ExtProps) {
  if (!isHttps(comp.url)) return null
  const audio = comp.component === 'AudioPlayer'
  const description = asText(comp.description, 80)
  return (
    <a
      href={comp.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className={cn(
        'flex min-h-12 items-center gap-3 rounded-lg border border-border bg-surface p-3 transition-colors hover:border-border-light',
        focusRing,
      )}
    >
      <PlayIcon size={20} weight="fill" aria-hidden className="shrink-0 text-brand-primary" />
      <span className="min-w-0 flex-1 type-body-dense text-text-primary">
        {description || (audio ? 'Open audio' : 'Open video')}
      </span>
      <span className="shrink-0 type-caption text-text-muted">{linkHost(comp.url)}</span>
    </a>
  )
}

/** Revvie chat catalog v1 (names match backend REVVIE_UI_COMPONENTS) plus basic-catalog extras. */
export const EXT_RENDERERS: Record<string, React.ComponentType<ExtProps>> = {
  Markdown,
  Callout,
  Badge,
  Stat,
  KeyValue,
  Table,
  Chart,
  ItemList,
  Steps,
  Progress,
  Code,
  Place,
  Entity,
  Accordion,
  Carousel,
  Icon,
  Video: MediaLink,
  AudioPlayer: MediaLink,
}

