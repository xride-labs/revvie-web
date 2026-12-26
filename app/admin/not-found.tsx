import Link from 'next/link'

import { EmptyState } from '@/components/patterns/empty-state'
import { Button } from '@/components/ui/button'

/** Quiet 404 inside the admin shell: no scene art in the admin (01 §4.8). */
export default function AdminNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col py-10">
      <EmptyState
        title="Page not found"
        description="This admin page doesn't exist. The link may be out of date."
        action={
          <Button asChild size="sm">
            <Link href="/admin">Back to dashboard</Link>
          </Button>
        }
      />
    </div>
  )
}
