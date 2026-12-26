'use client'

import * as React from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

import { cn } from '@/lib/utils'
import { SafeImage } from './blocks/safe-image'

/**
 * Markdown for assistant replies, styled with the design tokens. Links open in a new tab;
 * images go through SafeImage (untrusted hosts load only on click); tables follow the dense
 * table recipe (01 §4.4) in one bordered frame that scrolls sideways on narrow screens.
 */
const components: Components = {
  a: ({ node: _node, ...props }) => (
    <a
      {...props}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="text-brand-primary-text underline underline-offset-2 hover:no-underline"
    />
  ),
  img: ({ src, alt }) => (
    <SafeImage src={src} alt={alt ?? ''} className="my-1 h-44 w-full max-w-sm rounded-sm" />
  ),
  table: ({ node: _node, ...props }) => (
    <div className="overflow-x-auto rounded-sm border border-border">
      <table {...props} className="w-full border-collapse type-body-dense" />
    </div>
  ),
  th: ({ node: _node, ...props }) => (
    <th
      {...props}
      className="border-b border-border bg-surface px-3 py-2 text-left align-bottom type-label text-text-muted"
    />
  ),
  td: ({ node: _node, ...props }) => (
    <td
      {...props}
      className="border-b border-hairline px-3 py-2 align-top tabular-nums text-text-primary"
    />
  ),
  code: ({ node: _node, className, ...props }) => (
    <code
      {...props}
      className={cn(
        'rounded-xs bg-elevated px-1 py-0.5 font-mono text-[0.85em] text-text-primary',
        className,
      )}
    />
  ),
  pre: ({ node: _node, ...props }) => (
    <pre
      {...props}
      className="overflow-x-auto rounded-sm border border-border bg-elevated p-3 font-mono text-[13px] leading-5 [&_code]:bg-transparent [&_code]:p-0"
    />
  ),
}

export function ChatMarkdown({
  children,
  dense = false,
  className,
}: {
  children: string
  /** Smaller reading size for the co-pilot panel. */
  dense?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-2.5 break-words text-text-primary',
        dense ? 'type-body-dense' : 'type-body',
        '[&_blockquote]:border-l-2 [&_blockquote]:border-border-light [&_blockquote]:pl-3 [&_blockquote]:text-text-secondary',
        '[&_h1]:font-display [&_h1]:text-lg [&_h1]:font-bold [&_h2]:font-display [&_h2]:text-base [&_h2]:font-bold [&_h3]:font-display [&_h3]:font-semibold [&_h4]:font-display [&_h4]:font-semibold',
        '[&_hr]:border-border [&_li]:ml-5 [&_li]:pl-0.5 [&_ol]:list-decimal [&_ol]:space-y-1 [&_p]:m-0 [&_strong]:font-medium [&_strong]:text-text-primary [&_ul]:list-disc [&_ul]:space-y-1',
        className,
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  )
}
