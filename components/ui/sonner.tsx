'use client'

import { Toaster as Sonner, type ToasterProps } from 'sonner'

import { useActiveSchemeMode } from '@/lib/theme/use-color-scheme'

/**
 * Toasts (01 §4.9): bottom-centre pill, elevated surface, 1px border, shadow-md. A leading
 * 8px dot in the state colour replaces icons. Title Chakra Petch 700 13/18, message Atkinson
 * 12/17. 3500ms default. Copy: plain sentence, no exclamation marks, no emoji; errors say what
 * failed and what to do.
 */
function Dot({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={`mt-[5px] block size-2 shrink-0 rounded-full ${className}`}
    />
  )
}

const Toaster = ({ ...props }: ToasterProps) => {
  const mode = useActiveSchemeMode()

  return (
    <Sonner
      theme={mode}
      position="bottom-center"
      duration={3500}
      gap={8}
      className="toaster group"
      icons={{
        success: <Dot className="bg-live" />,
        info: <Dot className="bg-info" />,
        warning: <Dot className="bg-warning" />,
        error: <Dot className="bg-error" />,
        loading: (
          <span
            aria-hidden
            className="mt-[3px] block size-3 shrink-0 animate-spin rounded-full border-2 border-text-muted border-r-transparent"
          />
        ),
      }}
      style={
        {
          '--normal-bg': 'var(--rv-elevated)',
          '--normal-text': 'var(--rv-text-primary)',
          '--normal-border': 'var(--rv-border)',
          '--border-radius': '9999px',
          '--width': 'min(420px, calc(100vw - 32px))',
        } as React.CSSProperties
      }
      toastOptions={{
        unstyled: false,
        classNames: {
          toast:
            'rv-toast !items-start !gap-2.5 !rounded-[22px] !border !border-border !bg-elevated !py-2.5 !pr-10 !pl-4 !shadow-md !min-h-11',
          title:
            '!font-display !text-[13px] !leading-[18px] !font-bold !text-text-primary',
          description: '!font-sans !text-xs !leading-[17px] !text-text-secondary',
          icon: '!m-0 !w-auto !h-auto',
          closeButton:
            '!left-auto !right-2 !top-1/2 !-translate-y-1/2 !translate-x-0 !size-7 !rounded-full !border-0 !bg-transparent !text-text-muted hover:!bg-surface-light hover:!text-text-primary',
          actionButton:
            '!rounded-full !bg-brand-primary-fill !text-text-on-accent !font-display !font-bold !text-xs',
          cancelButton:
            '!rounded-full !bg-surface-light !text-text-primary !font-display !text-xs',
        },
        closeButtonAriaLabel: 'Dismiss notification',
      }}
      {...props}
    />
  )
}

export { Toaster }
export { toast } from 'sonner'
