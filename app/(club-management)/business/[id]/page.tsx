import { redirect } from 'next/navigation'

/**
 * Editing a business moved to the brand portal settings. `?business=` makes that business
 * the active one (contexts/business-context.tsx), so the old per-business links still land
 * on the right profile.
 */
export default async function BusinessDetailRedirect({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  redirect(`/brand/settings?business=${encodeURIComponent(id)}`)
}
