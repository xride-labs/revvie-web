/** Starts a browser download for in-memory content (calendar files, GPX). Client only. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Give the browser a tick to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadText(content: string, fileName: string, mime: string): void {
  downloadBlob(new Blob([content], { type: mime }), fileName)
}

/**
 * Fetches a non-JSON file through the BFF (`/api/gw/<path>`, same origin so the session cookie
 * rides along) and downloads it. Throws an Error carrying the backend's message on failure so
 * callers can toast it (e.g. "GPX export is a Revvie Pro feature").
 */
export async function downloadFromGateway(path: string, fileName: string): Promise<void> {
  const res = await fetch(`/api/gw/${path.replace(/^\//, '')}`, {
    credentials: 'same-origin',
  })
  if (!res.ok) {
    let message = `Download failed (${res.status}).`
    try {
      const body = (await res.json()) as { message?: string }
      if (body?.message) message = body.message
    } catch {
      // not JSON; keep the generic message
    }
    throw new Error(message)
  }
  downloadBlob(await res.blob(), fileName)
}
