/**
 * The closed-beta invite requests live in the Google Sheet behind the public form at
 * /launch/interest. These helpers turn the configured sheet URL into something safe to link
 * and to embed. Pure, unit-tested.
 */

/** The configured responses URL if it is a real https Google Docs/Sheets address, else null. */
export function responsesSheetUrl(raw: string | undefined | null): string | null {
  const value = (raw ?? '').trim()
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') return null
    return url.toString()
  } catch {
    return null
  }
}

/**
 * A Google Sheets "edit" link as its read-only "preview" form, which Google allows in an
 * iframe. Anything that isn't a Sheets document can't be embedded: returns null.
 */
export function embeddableSheetUrl(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (parsed.hostname !== 'docs.google.com' || !parsed.pathname.startsWith('/spreadsheets/d/')) {
      return null
    }
    parsed.pathname = parsed.pathname.replace(/\/(edit|view|preview)?(\/.*)?$/, '') + '/preview'
    parsed.hash = ''
    return parsed.toString()
  } catch {
    return null
  }
}
