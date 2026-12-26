'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState, KeyValueList, PageHeader, SectionHeader } from '@/components/patterns'
import { BrandPage, BrandPageGate, type ActiveBusiness } from '@/components/brand/brand-page'
import { formatDate } from '@/components/brand/format'
import { toastFailure } from '@/components/brand/notify'
import { SITE } from '@/config/site'
import {
  useCreateBillingCheckoutMutation,
  useGetBillingStatusQuery,
} from '@/features/business/api'

/**
 * Brand Pro billing. The API exposes the plan state only (`GET /payments/brand-status/:id`
 * → tier + expiry) and a hosted checkout (`POST /payments/brand-checkout`); there is no
 * price endpoint, so the price is shown on the payment provider's checkout page, never
 * hard-coded here. Brand Pro gates no backend feature today (brandTier is not read by any
 * route), and the page says so instead of listing benefits that do not exist.
 */
export default function BrandBillingPage() {
  return <BrandPageGate>{(active) => <Billing {...active} />}</BrandPageGate>
}

const SUPPORT_MAILTO = (business: string) =>
  `mailto:${SITE.contactEmail}?subject=${encodeURIComponent(`Brand Pro subscription: ${business}`)}`

function Billing({ business, businessId }: ActiveBusiness) {
  const billing = useGetBillingStatusQuery(businessId)
  const [checkout, { isLoading: redirecting }] = useCreateBillingCheckoutMutation()
  const isPro = billing.data?.tier === 'PRO'

  const startCheckout = async () => {
    const base = `${window.location.origin}/brand/billing`
    try {
      const { checkoutUrl } = await checkout({
        businessId,
        returnUrl: `${base}?status=success`,
        cancelUrl: `${base}?status=cancelled`,
      }).unwrap()
      window.location.assign(checkoutUrl)
    } catch (err) {
      toastFailure('start checkout', err)
    }
  }

  return (
    <BrandPage width="narrow">
      <PageHeader
        title="Billing"
        description={`Subscription for ${business.displayName}. Only the business owner can change it.`}
      />

      <div className="flex flex-col gap-8">
        <Suspense fallback={null}>
          <CheckoutReturnNotice onRefresh={billing.refetch} refreshing={billing.isFetching} />
        </Suspense>

        <section aria-labelledby="plan-heading">
          <SectionHeader id="plan-heading" title="Current plan" />
          {billing.isError ? (
            <ErrorState
              variant="panel"
              what="load your plan"
              error={billing.error}
              onRetry={billing.refetch}
              retrying={billing.isFetching}
            />
          ) : (
            <Card padding="lg" className="gap-4">
              {billing.isLoading ? (
                <div className="flex flex-col gap-2" aria-hidden>
                  <Skeleton className="h-7 w-40 rounded-[8px]" />
                  <Skeleton className="h-4 w-64 rounded-[6px]" />
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="type-headline text-text-primary">
                      {isPro ? 'Brand Pro' : 'Free'}
                    </p>
                    {isPro && (
                      <Badge tone="live" dot>
                        Active
                      </Badge>
                    )}
                  </div>
                  <KeyValueList
                    columns={2}
                    items={
                      isPro
                        ? [
                            { label: 'Billing', value: 'Monthly' },
                            { label: 'Paid until', value: formatDate(billing.data?.expiresAt) },
                          ]
                        : [{ label: 'Cost', value: 'Nothing to pay' }]
                    }
                  />
                </>
              )}
            </Card>
          )}
        </section>

        {!billing.isLoading && !billing.isError && (
          <section aria-labelledby="pro-heading">
            <SectionHeader id="pro-heading" title={isPro ? 'Manage Brand Pro' : 'Brand Pro'} />
            <Card padding="lg" className="gap-4">
              {isPro ? (
                <>
                  <p className="type-body text-text-secondary">
                    To cancel, change or get a receipt for your subscription, email us from the
                    owner account and we will sort it out.
                  </p>
                  <Button asChild variant="secondary" className="self-start">
                    <a href={SUPPORT_MAILTO(business.displayName)}>Email {SITE.contactEmail}</a>
                  </Button>
                </>
              ) : (
                <>
                  <p className="type-body text-text-secondary">
                    Brand Pro is a monthly subscription paid through our payments partner. You see
                    the price on the checkout page before you pay.
                  </p>
                  <p className="type-body text-text-secondary">
                    During the closed beta every tool in the brand portal also works on the free
                    plan, so there is no need to upgrade to keep using it.
                  </p>
                  <Button
                    className="self-start"
                    onClick={startCheckout}
                    loading={redirecting}
                    loadingText="Opening checkout"
                  >
                    Continue to checkout
                  </Button>
                </>
              )}
            </Card>
          </section>
        )}
      </div>
    </BrandPage>
  )
}

function CheckoutReturnNotice({
  onRefresh,
  refreshing,
}: {
  onRefresh: () => unknown
  refreshing: boolean
}) {
  const status = useSearchParams().get('status')
  if (status === 'success') {
    return (
      <Alert variant="success" role="status">
        <AlertTitle>Payment received</AlertTitle>
        <AlertDescription>
          <p>Your plan changes as soon as the payment provider confirms it, usually within a minute.</p>
          <Button
            size="xs"
            variant="secondary"
            className="mt-2"
            onClick={() => onRefresh()}
            loading={refreshing}
          >
            Check again
          </Button>
        </AlertDescription>
      </Alert>
    )
  }
  if (status === 'cancelled') {
    return (
      <Alert role="status">
        <AlertTitle>Checkout cancelled</AlertTitle>
        <AlertDescription>Nothing was charged.</AlertDescription>
      </Alert>
    )
  }
  return null
}
