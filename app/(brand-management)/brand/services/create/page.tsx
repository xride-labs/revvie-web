'use client'

import { useRouter } from 'next/navigation'

import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/patterns'
import { BrandPage, BrandPageGate } from '@/components/brand/brand-page'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import { useCreateServiceMutation } from '@/features/business/api'

import { EMPTY_SERVICE_FORM, ServiceForm, toServicePayload } from '../_components/service-form'

export default function CreateServicePage() {
  const router = useRouter()
  const [createService, { isLoading }] = useCreateServiceMutation()

  return (
    <BrandPageGate>
      {({ businessId }) => (
        <BrandPage width="narrow">
          <PageHeader
            back={{ href: '/brand/services', label: 'Services' }}
            title="Add a service"
            description="Riders see your active services on your business page once the business is verified."
          />
          <Card padding="lg">
            <ServiceForm
              initialValues={EMPTY_SERVICE_FORM}
              submitLabel="Add service"
              submitting={isLoading}
              onCancel={() => router.push('/brand/services')}
              onSubmit={async (values) => {
                try {
                  await createService({
                    businessId,
                    data: { ...toServicePayload(values), isActive: true },
                  }).unwrap()
                  toastSuccess('Service added')
                  router.push('/brand/services')
                } catch (err) {
                  toastFailure('add the service', err)
                }
              }}
            />
          </Card>
        </BrandPage>
      )}
    </BrandPageGate>
  )
}
