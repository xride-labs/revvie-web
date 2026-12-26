'use client'

import { RouteErrorState } from '@/components/errors/error-state'

export default function BrandManagementError(props: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <RouteErrorState
      {...props}
      scope="your brand workspace"
      homeHref="/brand/dashboard"
      homeLabel="Back to dashboard"
    />
  )
}
