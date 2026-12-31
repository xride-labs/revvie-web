'use client'

import { usePathname, useSearchParams } from 'next/navigation'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/patterns'

import { useUrlSearch } from '../_lib/use-url-search'
import { BusinessPanel } from './_components/business-panel'
import { CampaignsPanel } from './_components/campaigns-panel'
import { DiscountsPanel } from './_components/discounts-panel'

const TABS = ['businesses', 'campaigns', 'discounts'] as const
type Tab = (typeof TABS)[number]

export default function AdminBrandsPage() {
  const pathname = usePathname()
  const params = useSearchParams()
  const raw = params.get('tab')
  const tab: Tab = (TABS as readonly string[]).includes(raw ?? '')
    ? (raw as Tab)
    : 'businesses'
  const [search, setSearch] = useUrlSearch()

  const setTab = (next: string) => {
    const q = new URLSearchParams(params.toString())
    if (next === 'businesses') q.delete('tab')
    else q.set('tab', next)
    const qs = q.toString()
    // Only the address changes: router.replace would wait for a server round trip first.
    window.history.replaceState(null, '', qs ? `${pathname}?${qs}` : pathname)
  }

  return (
    <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-5">
      <PageHeader
        title="Brands"
        description="Businesses on Revvie, their ad campaigns and their discounts. New business submissions and campaigns also wait in Approvals."
      >
        <TabsList variant="line" aria-label="Brand sections">
          <TabsTrigger value="businesses">Businesses</TabsTrigger>
          <TabsTrigger value="campaigns">Ad campaigns</TabsTrigger>
          <TabsTrigger value="discounts">Discounts</TabsTrigger>
        </TabsList>
      </PageHeader>
      <TabsContent value="businesses">
        <BusinessPanel search={search} onSearchChange={setSearch} />
      </TabsContent>
      <TabsContent value="campaigns">
        <CampaignsPanel />
      </TabsContent>
      <TabsContent value="discounts">
        <DiscountsPanel />
      </TabsContent>
    </Tabs>
  )
}
