'use client'

import { ErrorState, PageHeader } from '@/components/patterns'
import { PageSkeleton } from '@/components/loading/page-skeleton'
import { BrandPage, BrandPageGate, type ActiveBusiness } from '@/components/brand/brand-page'
import { useGetBusinessQuery } from '@/features/business/api'

import { BrandImagesSection } from './_components/brand-images-section'
import { ProfileForm } from './_components/profile-form'
import { VerificationSection } from './_components/verification-section'

export default function BrandSettingsPage() {
  return <BrandPageGate skeletonRows={4}>{(active) => <Settings {...active} />}</BrandPageGate>
}

function Settings({ businessId }: ActiveBusiness) {
  // The details payload is the freshest copy (uploads and PATCHes invalidate it).
  const details = useGetBusinessQuery(businessId)

  if (details.isLoading) return <PageSkeleton rows={4} />
  if (details.isError || !details.data) {
    return (
      <BrandPage width="narrow">
        <ErrorState
          variant="panel"
          what="load your business"
          error={details.error}
          onRetry={details.refetch}
          retrying={details.isFetching}
        />
      </BrandPage>
    )
  }
  const business = details.data

  return (
    <BrandPage width="narrow">
      <PageHeader
        title="Settings"
        description="Your business profile, images and verification."
      />
      <div className="flex flex-col gap-8">
        <VerificationSection business={business} />
        <BrandImagesSection business={business} />
        {/* Remount when another business is selected so the form starts from its data. */}
        <ProfileForm key={business.id} business={business} />
      </div>
    </BrandPage>
  )
}
