'use server'

import {
  INVITE_FORM_RESPONSE_URL,
  buildInviteFormBody,
  inviteRequestSchema,
  type InviteRequestState,
} from '../_lib/invite-form'
import { SITE } from '@/config/site'

const FIELDS = ['email', 'role', 'reason', 'bike', 'notes'] as const

function readValues(formData: FormData) {
  const values: Partial<Record<(typeof FIELDS)[number], string>> = {}
  for (const key of FIELDS) {
    const v = formData.get(key)
    if (typeof v === 'string') values[key] = v
  }
  return values
}

/**
 * Server action behind "Request an invite": validates, then records the request in the
 * launch-interest Google Form (see ../_lib/invite-form.ts). Runs on the server so the browser
 * never talks to Google and we can tell the person whether it really went through.
 */
export async function submitInviteRequest(
  _prev: InviteRequestState,
  formData: FormData,
): Promise<InviteRequestState> {
  const values = readValues(formData)

  // Honeypot: real people never see or fill this field. Pretend success, record nothing.
  const trap = formData.get('company_website')
  if (typeof trap === 'string' && trap.trim() !== '') {
    return { status: 'success', email: values.email ?? '' }
  }

  const parsed = inviteRequestSchema.safeParse(values)
  if (!parsed.success) {
    const fieldErrors: Partial<Record<(typeof FIELDS)[number], string>> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0]
      if (typeof key === 'string' && (FIELDS as readonly string[]).includes(key)) {
        fieldErrors[key as (typeof FIELDS)[number]] ??= issue.message
      }
    }
    return {
      status: 'error',
      message: 'Check the highlighted fields.',
      fieldErrors,
      values,
    }
  }

  try {
    const res = await fetch(INVITE_FORM_RESPONSE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: buildInviteFormBody(parsed.data).toString(),
      cache: 'no-store',
      redirect: 'follow',
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) {
      console.error('[invite-request] form intake rejected the request', {
        status: res.status,
      })
      return {
        status: 'error',
        message: `Couldn't send your request. Try again, or email ${SITE.contactEmail}.`,
        values,
      }
    }
  } catch (error) {
    console.error('[invite-request] form intake unreachable', {
      name: error instanceof Error ? error.name : 'unknown',
    })
    return {
      status: 'error',
      message: `Couldn't reach the invite list. Try again, or email ${SITE.contactEmail}.`,
      values,
    }
  }

  return { status: 'success', email: parsed.data.email }
}
