/** Whether the server will take this as a website. It adds https:// when there is none. */
export function isWebsite(value: string): boolean {
  const raw = value.trim()
  try {
    new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    return true
  } catch {
    return false
  }
}
