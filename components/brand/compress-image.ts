'use client'

/**
 * Campaign creatives and catalogue photos have no upload endpoint yet: the backend stores
 * the `imageUrl` / `images[]` strings as sent, and accepts data URLs. To keep those rows
 * (and the 25 MB JSON body limit) sane, images are downscaled in the browser to at most
 * `maxEdge` px and re-encoded as WebP (JPEG where WebP encoding is unsupported) before they
 * are sent. SVGs are passed through. Backend gap recorded in the brand portal report:
 * an upload route for `businesses/<id>/campaigns|products` would let these be CDN URLs.
 */
export async function compressImageDataUrl(
  dataUrl: string,
  { maxEdge = 1600, quality = 0.82 }: { maxEdge?: number; quality?: number } = {},
): Promise<string> {
  if (typeof window === 'undefined' || !dataUrl.startsWith('data:image/')) return dataUrl
  if (dataUrl.startsWith('data:image/svg')) return dataUrl

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('Could not read this image'))
    el.src = dataUrl
  })

  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight))
  const width = Math.max(1, Math.round(img.naturalWidth * scale))
  const height = Math.max(1, Math.round(img.naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl
  ctx.drawImage(img, 0, 0, width, height)

  const webp = canvas.toDataURL('image/webp', quality)
  const out = webp.startsWith('data:image/webp')
    ? webp
    : canvas.toDataURL('image/jpeg', quality)
  // Never make an already small image bigger.
  return out.length < dataUrl.length ? out : dataUrl
}
