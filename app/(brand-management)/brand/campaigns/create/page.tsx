'use client'

import { useRouter } from 'next/navigation'

import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/patterns'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import { BrandPage, BrandPageGate } from '@/components/brand/brand-page'
import {
  useCreateCampaignMutation,
  useUploadCampaignImageMutation,
} from '@/features/business/api'

import { CampaignForm } from '../_components/campaign-form'
import {
  EMPTY_CAMPAIGN_FORM,
  toCampaignPayload,
  withHostedImage,
} from '../_lib/campaign-form'

export default function CreateCampaignPage() {
  const router = useRouter()
  const [createCampaign, { isLoading }] = useCreateCampaignMutation()
  const [uploadImage, { isLoading: uploading }] = useUploadCampaignImageMutation()

  return (
    <BrandPageGate>
      {({ business, businessId }) => (
        <BrandPage width="narrow">
          <PageHeader
            back={{ href: '/brand/campaigns', label: 'Campaigns' }}
            title="New campaign"
            description={
              business.verification === 'APPROVED'
                ? 'The Revvie team reviews every campaign before riders see it.'
                : 'The Revvie team reviews every campaign. Riders only see ads once your business is verified.'
            }
          />
          <Card padding="lg">
            <CampaignForm
              initialValues={EMPTY_CAMPAIGN_FORM}
              submitLabel="Submit for review"
              submitting={isLoading || uploading}
              hasPin={business.latitude != null && business.longitude != null}
              onCancel={() => router.push('/brand/campaigns')}
              onSubmit={async (values) => {
                try {
                  const hosted = await withHostedImage(values, (file) =>
                    uploadImage({ businessId, file }).unwrap(),
                  )
                  await createCampaign({
                    businessId,
                    data: toCampaignPayload(hosted),
                  }).unwrap()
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
