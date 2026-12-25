import { fileToDataUrl } from '@/lib/media-utils'

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

/**
 * Uploads travel as base64 JSON through the BFF (`/api/gw`), whose hosted request body limit is
 * about 4.5 MB, and the backend caps avatars at 5 MB and covers at 8 MB. Large photos are
 * therefore downscaled in the browser (longest side `maxSide`, JPEG 0.85) before upload, so a
 * phone photo just works instead of failing with a size error.
 */
const MAX_DATA_URL_CHARS = 4_000_000

export class ImageUploadError extends Error {}

export async function prepareImageForUpload(file: File, maxSide: number): Promise<string> {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new ImageUploadError('Use a JPG, PNG or WebP image.')
  }
  const original = await fileToDataUrl(file)
  const dims = await readDimensions(original).catch(() => null)
  const needsResize =
    original.length > MAX_DATA_URL_CHARS || (dims !== null && Math.max(dims.w, dims.h) > maxSide)
  if (!needsResize) return original
  if (!dims) throw new ImageUploadError("Couldn't read that image. Try another file.")

  const scale = Math.min(1, maxSide / Math.max(dims.w, dims.h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(dims.w * scale)
  canvas.height = Math.round(dims.h * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ImageUploadError("Couldn't process that image. Try a smaller file.")
  ctx.drawImage(dims.img, 0, 0, canvas.width, canvas.height)
  const resized = canvas.toDataURL('image/jpeg', 0.85)
  if (resized.length > MAX_DATA_URL_CHARS) {
    throw new ImageUploadError('That image is too large. Choose one under 3 MB.')
  }
  return resized
}

function readDimensions(src: string): Promise<{ w: number; h: number; img: HTMLImageElement }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight, img })
    img.onerror = () => reject(new Error('decode failed'))
    img.src = src
  })
}
