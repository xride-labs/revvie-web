'use client'

import { Card } from '@/components/ui/card'
import { ImageDropzone } from '@/components/ui/image-dropzone'
import { SectionHeader, describeError } from '@/components/patterns'
import { toastFailure, toastSuccess } from '@/components/brand/notify'
import {
  useUpdateBusinessMutation,
  useUploadBusinessBrandImageMutation,
} from '@/features/business/api'
import type { BusinessProfile } from '@/entities/business/model'

/**
 * Logo and cover through the dedicated, permission-checked endpoint
 * (`POST /media/upload/business/:id?kind=logo|cover`, G-B3). The endpoint stores the new URL
 * on the business itself, so there is no follow-up PATCH. Removing clears the column with
 * `PATCH /business/:id`.
 */
export function BrandImagesSection({ business }: { business: BusinessProfile }) {
  const [upload] = useUploadBusinessBrandImageMutation()
  const [update] = useUpdateBusinessMutation()

  // On failure, throw: ImageDropzone shows the message inline and as a toast.
  const uploadKind = async (kind: 'logo' | 'cover', file: string) => {
    try {
      await upload({ businessId: business.id, file, kind }).unwrap()
    } catch (err) {
      const info = describeError(err)
      const what = kind === 'logo' ? 'logo' : 'cover'
      throw new Error(
        info.status && info.status < 500 && info.message
          ? `Couldn't upload the ${what}: ${info.message}`
          : `Couldn't upload the ${what}. Try again in a moment.`,
      )
    }
    toastSuccess(kind === 'logo' ? 'Logo updated' : 'Cover updated')
  }

  const clear = async (field: 'logoUrl' | 'bannerUrl') => {
    try {
      await update({ id: business.id, data: { [field]: null } }).unwrap()
      toastSuccess(field === 'logoUrl' ? 'Logo removed' : 'Cover removed')
    } catch (err) {
      toastFailure(field === 'logoUrl' ? 'remove the logo' : 'remove the cover', err)
    }
  }

  return (
    <section aria-labelledby="images-heading">
      <SectionHeader
        id="images-heading"
        title="Logo and cover"
        description="Shown on your business page and next to your listings and ads."
      />
      <Card padding="lg">
        <div className="grid gap-6 sm:grid-cols-[200px_1fr]">
          <ImageDropzone
            label="Logo"
            description="Square, at least 400 px. Up to 5 MB."
            value={business.logoUrl ?? null}
            aspectRatio="square"
            onUpload={(dataUrl) => uploadKind('logo', dataUrl)}
            onRemove={business.logoUrl ? () => void clear('logoUrl') : undefined}
          />
          <ImageDropzone
            label="Cover"
            description="Wide, about 1200 × 400 px. Up to 5 MB."
            value={business.bannerUrl ?? null}
            aspectRatio="banner"
            onUpload={(dataUrl) => uploadKind('cover', dataUrl)}
            onRemove={business.bannerUrl ? () => void clear('bannerUrl') : undefined}
          />
        </div>
      </Card>
    </section>
  )
}
