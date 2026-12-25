'use client'

import type { ReactElement } from 'react'
import {
  CheckCircleIcon,
  DotsThreeIcon,
  EyeIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

export interface CRUDAction {
  id: string
  label: string
  icon?: ReactElement
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost'
  onClick: () => void | Promise<void>
  disabled?: boolean
  loading?: boolean
  className?: string
}

interface AdminCRUDPopoverProps {
  actions: CRUDAction[]
  /** Names the row for screen readers, e.g. "Actions for KTM Riders". */
  label?: string
  triggerClassName?: string
  contentClassName?: string
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'right' | 'bottom' | 'left'
}

/**
 * Row overflow menu for admin tables (kept for the existing list pages; new code can use
 * `RowActions` from components/patterns). A real menu: arrow keys, Esc, focus return.
 * Destructive handlers should open a ConfirmDialog rather than act immediately.
 */
export function AdminCRUDPopover({
  actions,
  label = 'Row actions',
  triggerClassName,
  contentClassName,
  align = 'end',
  side = 'bottom',
}: AdminCRUDPopoverProps) {
  if (actions.length === 0) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className={cn('text-text-secondary', triggerClassName)}
          aria-label={label}
        >
          <DotsThreeIcon size={20} weight="bold" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className={cn('min-w-44', contentClassName)}>
        {actions.map((action) => (
          <DropdownMenuItem
            key={action.id}
            variant={action.variant === 'destructive' ? 'destructive' : 'default'}
            disabled={action.disabled || action.loading}
            onSelect={() => void action.onClick()}
            className={action.className}
          >
            {action.loading ? (
              <span
                aria-hidden
                className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
              />
            ) : (
              action.icon
            )}
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Pre-configured actions for the common cases. */
export const CRUDActionBuilders = {
  view: (onClick: () => void, disabled?: boolean): CRUDAction => ({
    id: 'view',
    label: 'View details',
    icon: <EyeIcon size={18} aria-hidden />,
    onClick,
    disabled,
  }),

  edit: (onClick: () => void, disabled?: boolean): CRUDAction => ({
    id: 'edit',
    label: 'Edit',
    icon: <PencilSimpleIcon size={18} aria-hidden />,
    onClick,
    disabled,
  }),

  delete: (onClick: () => void, disabled?: boolean, loading?: boolean): CRUDAction => ({
    id: 'delete',
    label: 'Delete',
    icon: <TrashIcon size={18} aria-hidden />,
    variant: 'destructive',
    onClick,
    disabled,
    loading,
  }),

  verify: (onClick: () => void, disabled?: boolean, loading?: boolean): CRUDAction => ({
    id: 'verify',
    label: 'Verify',
    icon: <CheckCircleIcon size={18} aria-hidden />,
    onClick,
    disabled,
    loading,
  }),

  unverify: (onClick: () => void, disabled?: boolean, loading?: boolean): CRUDAction => ({
    id: 'unverify',
    label: 'Remove verification',
    icon: <WarningCircleIcon size={18} aria-hidden />,
    onClick,
    disabled,
    loading,
  }),

  create: (onClick: () => void, disabled?: boolean): CRUDAction => ({
    id: 'create',
    label: 'Create new',
    icon: <PlusIcon size={18} aria-hidden />,
    onClick,
    disabled,
  }),

  custom: (
    id: string,
    label: string,
    onClick: () => void,
    options?: Partial<CRUDAction>,
  ): CRUDAction => ({
    id,
    label,
    onClick,
    ...options,
  }),
}
