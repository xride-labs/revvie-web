import { LogoMark } from '@/components/patterns/logo'
import type { SceneArtName } from '@/components/patterns/scene-art'
import { StatusPanel } from '@/components/share/status-panel'
import { Button } from '@/components/ui/button'
import { CONTACT_MAILTO, SITE } from '@/config/site'

/**
 * Full-page status for an organisation subdomain ({slug}.revvie…) that `proxy.ts` could not
 * serve. Every link is absolute to the main site: on the tenant host, "/" is rewritten to
 * this same page again.
 */
export function TenantStatusScreen({
  art,
  eyebrow,
  title,
  description,
}: {
  art: SceneArtName
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex h-16 items-center border-b border-border px-4 sm:px-6">
        <a
          href={SITE.url}
          className="inline-flex min-h-11 items-center gap-2.5 rounded-sm"
          aria-label="Revvie home"
        >
          <LogoMark size={32} priority />
          <span className="font-display text-lg font-bold text-text-primary">Revvie</span>
        </a>
      </header>
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-12">
        <StatusPanel
          art={art}
          eyebrow={eyebrow}
          title={title}
          description={description}
          actions={
            <>
              <Button asChild>
                <a href={SITE.url}>Go to Revvie</a>
              </Button>
              <Button asChild variant="secondary">
                <a href={CONTACT_MAILTO}>Contact us</a>
              </Button>
            </>
          }
        />
      </main>
    </div>
  )
}
