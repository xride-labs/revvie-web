'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ErrorState,
  KeyValueList,
  PageHeader,
  SectionHeader,
} from '@/components/patterns'
import {
  BrandPage,
  BrandPageGate,
  type ActiveBusiness,
} from '@/components/brand/brand-page'
import { formatDate } from '@/components/brand/format'
import { SITE } from '@/config/site'
import { useGetBillingStatusQuery } from '@/features/business/api'

/**
 * Brand billing: the plan state only (`GET /payments/brand-status/:id` → tier + expiry).
 * Brand Pro is not on sale: it unlocks nothing yet, and the server refuses its checkout.
 * A business that already pays can still reach us to change or cancel.
 */
export default function BrandBillingPage() {
  return <BrandPageGate>{(active) => <Billing {...active} />}</BrandPageGate>
}

const SUPPORT_MAILTO = (business: string) =>
  `mailto:${SITE.contactEmail}?subject=${encodeURIComponent(`Brand Pro subscription: ${business}`)}`

function Billing({ business, businessId }: ActiveBusiness) {
  const billing = useGetBillingStatusQuery(businessId)
  const isPro = billing.data?.tier === 'PRO'

  return (
    <BrandPage width="narrow">
      <PageHeader title="Billing" description={`The plan for ${business.displayName}.`} />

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
                {isPro ? (
                  <>
                    <KeyValueList
                      columns={2}
                      items={[
                        { label: 'Billing', value: 'Monthly' },
                        {
                          label: 'Paid until',
                          value: formatDate(billing.data?.expiresAt),
                        },
                      ]}
                    />
                    <p className="type-body text-text-secondary">
                      To cancel, change or get a receipt, email us from the owner account.
                    </p>
                    <Button asChild variant="secondary" className="self-start">
                      <a href={SUPPORT_MAILTO(business.displayName)}>
                        Email {SITE.contactEmail}
                      </a>
                    </Button>
                  </>
                ) : (
                  <p className="type-body text-text-secondary">
                    Nothing to pay. Every brand tool is free during the closed beta.
                  </p>
                )}
              </>
            )}
          </Card>
        )}
      </section>
    </BrandPage>
  )
}
