'use client'

import { MotionConfig } from 'motion/react'

import { StoreProvider } from '@/core/store/store-provider'
import { Toaster } from '@/components/ui/sonner'
import { BrandingProvider } from '@/components/providers/branding-provider'
import { TenantProvider } from '@/contexts/tenant-context'

interface ProvidersProps {
  children: React.ReactNode
}

export function Providers({ children }: ProvidersProps) {
  return (
    <StoreProvider>
      <TenantProvider>
        <BrandingProvider>
          {/* Every motion animation honours prefers-reduced-motion (01 §3.4). */}
          <MotionConfig reducedMotion="user">
            {children}
            <Toaster closeButton />
          </MotionConfig>
        </BrandingProvider>
      </TenantProvider>
    </StoreProvider>
  )
}
