/** A full http(s) link that the server will also take. */
export function isHttpLink(value: string): boolean {
  try {
    const url = new URL(value)
    // Chrome and Edge keep a space in the host as %20 instead of throwing; the server refuses it.
    return /^https?:$/.test(url.protocol) && !url.hostname.includes('%')
  } catch {
    return false
  }
}

/** Whether the server will take this as a website. It adds https:// when there is none. */
export function isWebsite(value: string): boolean {
  const raw = value.trim()
  return isHttpLink(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
}
