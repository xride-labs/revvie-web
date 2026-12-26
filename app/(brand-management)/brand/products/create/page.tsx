'use client'

import { useRouter } from 'next/navigation'

import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/patterns'
import { BrandPage, BrandPageGate } from '@/components/brand/brand-page'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import { useCreateBrandProductMutation } from '@/features/business/api'

import { ProductForm } from '../_components/product-form'
import { CATALOGUE_COPY, EMPTY_PRODUCT_FORM, toProductPayload } from '../_lib/product-form'

/**
 * Adds a product to the business catalogue (`POST /business/:id/products`). Marketplace
 * listings (things for sale to riders) are created at /brand/marketplace/create.
 */
export default function CreateProductPage() {
  const router = useRouter()
  const [createProduct, { isLoading }] = useCreateBrandProductMutation()

  return (
    <BrandPageGate>
      {({ business, businessId }) => {
        const copy =
          CATALOGUE_COPY[business.categories?.[0] ?? 'BRAND'] ?? CATALOGUE_COPY.BRAND
        return (
          <BrandPage width="narrow">
            <PageHeader
              back={{ href: '/brand/products', label: copy.title }}
              title={copy.addLabel}
              description="Products appear in the catalogue on your business page."
            />
            <Card padding="lg">
              <ProductForm
                initialValues={EMPTY_PRODUCT_FORM}
                submitLabel={copy.addLabel}
                submitting={isLoading}
                onCancel={() => router.push('/brand/products')}
                onSubmit={async (values) => {
                  try {
                    await createProduct({
                      businessId,
                      data: { ...toProductPayload(values), isActive: true, isFeatured: false },
                    }).unwrap()
                    toastSuccess('Product added')
                    router.push('/brand/products')
                  } catch (err) {
                    toastFailure('add the product', err)
                  }
                }}
              />
            </Card>
          </BrandPage>
        )
      }}
    </BrandPageGate>
  )
}
