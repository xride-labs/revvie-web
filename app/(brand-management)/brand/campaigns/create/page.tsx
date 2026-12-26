'use client'

import { useRouter } from 'next/navigation'

import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/patterns'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import { BrandPage, BrandPageGate } from '@/components/brand/brand-page'
import { useCreateCampaignMutation } from '@/features/business/api'

import { CampaignForm } from '../_components/campaign-form'
import { EMPTY_CAMPAIGN_FORM, toCampaignPayload } from '../_lib/campaign-form'

export default function CreateCampaignPage() {
  const router = useRouter()
  const [createCampaign, { isLoading }] = useCreateCampaignMutation()

  return (
    <BrandPageGate>
      {({ businessId }) => (
        <BrandPage width="narrow">
          <PageHeader
            back={{ href: '/brand/campaigns', label: 'Campaigns' }}
            title="New campaign"
            description="The Revvie team reviews every campaign before riders see it."
          />
          <Card padding="lg">
            <CampaignForm
              initialValues={EMPTY_CAMPAIGN_FORM}
              submitLabel="Submit for review"
              submitting={isLoading}
              onCancel={() => router.push('/brand/campaigns')}
              onSubmit={async (values) => {
                try {
                  await createCampaign({ businessId, data: toCampaignPayload(values) }).unwrap()
                  toastSuccess('Campaign submitted for review')
                  router.push('/brand/campaigns')
                } catch (err) {
                  toastFailure('submit the campaign', err)
                }
              }}
            />
          </Card>
        </BrandPage>
      )}
    </BrandPageGate>
  )
}
