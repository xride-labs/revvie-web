'use client'

import { RouteErrorState } from '@/components/errors/error-state'

export default function AdminError(props: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <RouteErrorState
      {...props}
      scope="the admin console"
      homeHref="/admin"
      homeLabel="Back to dashboard"
    />
  )
}
