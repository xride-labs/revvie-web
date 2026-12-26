import { PublicFooter } from '@/components/public/public-footer'
import { PublicHeader } from '@/components/public/public-header'

export default function DownloadLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <PublicHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <PublicFooter />
    </div>
  )
}
