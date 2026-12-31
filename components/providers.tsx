'use client'

import { useEffect } from 'react'
import { MotionConfig } from 'motion/react'

import { StoreProvider } from '@/core/store/store-provider'
import { toast, Toaster } from '@/components/ui/sonner'
import { takeFlash } from '@/lib/sign-out'
import { BrandingProvider } from '@/components/providers/branding-provider'
import { TenantProvider } from '@/contexts/tenant-context'

/** Says what a full reload would have swallowed. Sits after the Toaster, which must listen first. */
function FlashToast() {
  useEffect(() => {
    const message = takeFlash()
    if (message) toast.success(message)
  }, [])
  return null
}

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
            <FlashToast />
          </MotionConfig>
        </BrandingProvider>
      </TenantProvider>
    </StoreProvider>
  )
}
