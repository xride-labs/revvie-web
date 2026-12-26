import { fileToDataUrl } from '@/lib/media-utils'

/**
 * Listing photos travel as base64 data URLs in a JSON body through the BFF (`/api/gw`), whose
 * host caps request bodies at about 4.5 MB, while phone photos are often 5-12 MB. The backend
 * resizes every listing photo to 1000 px anyway, so the browser scales the photo down to at
 * most 1600 px on its long edge and re-encodes it as JPEG before upload. That keeps each
 * request well under the cap without visible loss.
 */

export const ACCEPTED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const MAX_SOURCE_PHOTO_MB = 20
export const MAX_PHOTOS = 10
const MAX_EDGE = 1600
const JPEG_QUALITY = 0.85
/** Upload ceiling after preparation (base64 adds ~33%, the BFF cap is ~4.5 MB). */
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024

export function photoProblem(file: File): string | null {
  if (!(ACCEPTED_PHOTO_TYPES as readonly string[]).includes(file.type)) {
    return `${file.name} is not a JPG, PNG or WebP photo.`
  }
  if (file.size > MAX_SOURCE_PHOTO_MB * 1024 * 1024) {
    return `${file.name} is larger than ${MAX_SOURCE_PHOTO_MB} MB.`
  }
  return null
}

/** Long-edge scale that fits `MAX_EDGE`, never upscaling. */
export function fitWithin(width: number, height: number, maxEdge = MAX_EDGE) {
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

function dataUrlBytes(dataUrl: string): number {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  return Math.floor((base64.length * 3) / 4)
}

export async function preparePhotoForUpload(file: File): Promise<string> {
  try {
    const bitmap = await createImageBitmap(file)
    const { width, height } = fitWithin(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('no 2d context')
    context.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()
    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY)
    if (dataUrlBytes(dataUrl) <= MAX_UPLOAD_BYTES) return dataUrl
  } catch {
    // Fall through to the original file below.
  }
  const original = await fileToDataUrl(file)
  if (dataUrlBytes(original) > MAX_UPLOAD_BYTES) {
    throw new Error(`${file.name} is too large to upload. Try a smaller photo.`)
  }
  return original
}
