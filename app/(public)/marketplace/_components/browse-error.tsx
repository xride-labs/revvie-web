'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { ErrorState } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import type { SerializedGatewayError } from '@/core/http/errors'

import { browseHref, hasNarrowing, type BrowseParams } from '../_lib/browse-params'
import { BrowseFrame, BrowseHeader } from './browse-header'

/** The browse query failed upstream: keep the page frame, explain, offer a real retry. */
export function BrowseError({
  params,
  error,
}: {
  params: BrowseParams
  error: SerializedGatewayError
}) {
  const router = useRouter()
  const [pending, startTransition] = React.useTransition()

  return (
    <BrowseFrame>
      <BrowseHeader />
      <ErrorState
        what="load listings"
        error={error}
        onRetry={() => startTransition(() => router.refresh())}
        retrying={pending}
        actions={
          hasNarrowing(params) ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={browseHref({ sort: 'newest', page: 1, area: params.area })}>
                Clear filters
              </Link>
            </Button>
          ) : undefined
        }
      />
    </BrowseFrame>
  )
}
