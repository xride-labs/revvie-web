'use client'

import * as React from 'react'
import Link from 'next/link'

import { describeError } from '@/components/patterns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { toast } from '@/components/ui/sonner'
import { cn } from '@/lib/utils'
import { initials } from '@/shared/lib/initials'

/**
 * Small building blocks shared by the club console pages (list, detail, manage,
 * analytics, create). Local to the clubs area: anything generic lives in
 * `components/patterns`.
 */

/** Page frame for every clubs route (the console shell's <main> has no padding). */
export function ClubsPage({
  className,
  children,
  width = 'default',
}: {
  className?: string
  children: React.ReactNode
  width?: 'default' | 'narrow'
}) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 pt-6 pb-10 md:px-6 lg:px-8',
        width === 'narrow' ? 'max-w-3xl' : 'max-w-6xl',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Club logo: square-ish (radius 12) so it reads as a club, not a person. */
export function ClubLogo({
  name,
  image,
  className,
}: {
  name: string
  image?: string | null
  className?: string
}) {
  return (
    <Avatar className={cn('size-10 rounded-sm', className)}>
      {image ? <AvatarImage src={image} alt="" /> : null}
      <AvatarFallback className="rounded-sm">{initials(name)}</AvatarFallback>
    </Avatar>
  )
}

/** Avatar + name (+ optional caption) for table cells and lists. Links to the profile. */
export function PersonCell({
  id,
  name,
  avatar,
  caption,
  link = true,
}: {
  id: string
  name: string | null | undefined
  avatar?: string | null
  caption?: React.ReactNode
  link?: boolean
}) {
  const display = name?.trim() || 'Unnamed rider'
  // Table cells are `nowrap`; a long name has to wrap or it pushes the other columns off a phone.
  const label = (
    <span className="type-title-sm text-text-primary [overflow-wrap:anywhere]">{display}</span>
  )
  return (
    <div className="flex min-w-0 items-center gap-3 whitespace-normal">
      <Avatar className="size-9">
        {avatar ? <AvatarImage src={avatar} alt="" /> : null}
        <AvatarFallback>{initials(name)}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-col">
        {link ? (
          <Link
            href={`/profile/${id}`}
            className="w-fit rounded-xs hover:underline hover:underline-offset-4"
          >
            {label}
          </Link>
        ) : (
          label
        )}
        {caption ? (
          <span className="type-caption break-words text-text-secondary">{caption}</span>
        ) : null}
      </div>
    </div>
  )
}

/**
 * Radio list for 2-4 mutually exclusive settings (join policy, visibility). Native radios
 * for keyboard and screen-reader behaviour; rows separated by hairlines, not nested boxes.
 */
export function RadioList<T extends string>({
  name,
  legend,
  value,
  onChange,
  options,
  disabled,
}: {
  name: string
  legend: React.ReactNode
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string; description?: string }[]
  disabled?: boolean
}) {
  return (
    <fieldset className="flex flex-col gap-1" disabled={disabled}>
      <legend className="mb-1 font-display text-xs font-semibold tracking-[0.4px] text-text-secondary">
        {legend}
      </legend>
      <div className="flex flex-col divide-y divide-hairline">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-start gap-3 py-3 has-disabled:cursor-not-allowed has-disabled:opacity-50"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="mt-0.5 size-5 shrink-0 accent-brand-primary"
            />
            <span className="flex flex-col gap-0.5">
              <span className="type-title-sm text-text-primary">{option.label}</span>
              {option.description && (
                <span className="type-caption text-text-secondary">{option.description}</span>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** A setting row: label + description on the left, a control (Switch) on the right. */
export function SettingRow({
  title,
  description,
  htmlFor,
  children,
}: {
  title: string
  description?: string
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <label htmlFor={htmlFor} className="type-title-sm text-text-primary">
          {title}
        </label>
        {description && <p className="type-caption text-text-secondary">{description}</p>}
      </div>
      {children}
    </div>
  )
}

/**
 * A club page that cannot exist: unknown id (404) or a mangled one, which the API refuses
 * with 400. Neither is worth a "Try again".
 */
export function isMissingClub(error: unknown): boolean {
  const { status } = describeError(error)
  return status === 404 || status === 400
}

/** Human message for a failed mutation, with the API's own text when it has one. */
export function errorText(error: unknown, fallback: string): string {
  return describeError(error).message ?? fallback
}

/**
 * Run a mutation with a toast on each outcome. Returns true on success so callers can
 * close dialogs. Copy: plain sentence, no exclamation marks (01 §4.9).
 */
export async function runWithToast(
  action: () => Promise<unknown>,
  messages: { success: string; error: string; description?: string },
): Promise<boolean> {
  try {
    await action()
    toast.success(messages.success, messages.description ? { description: messages.description } : undefined)
    return true
  } catch (err) {
    toast.error(messages.error, { description: errorText(err, 'Try again in a moment.') })
    return false
  }
}
