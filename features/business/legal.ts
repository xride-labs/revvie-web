import type { BusinessLegal } from './schemas'

/** The seller details as typed into the setup and settings forms. */
export interface LegalValues {
  legalName: string
  registeredAddress: string
  gstin: string
  udyamNumber: string
  grievanceContact: string
}

export type LegalErrors = Partial<Record<keyof LegalValues, string>>

/** Same formats as `updateBusinessSchema` (backend business.routes.ts). */
const GSTIN = /^\d{2}[A-Z0-9]{13}$/
const UDYAM = /^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/

export function legalValues(b?: BusinessLegal): LegalValues {
  return {
    legalName: b?.legalName ?? '',
    registeredAddress: b?.registeredAddress ?? '',
    gstin: b?.gstin ?? '',
    udyamNumber: b?.udyamNumber ?? '',
    grievanceContact: b?.grievanceContact ?? '',
  }
}

/**
 * `required` is for setup: the e-commerce rules want a name, address, grievance contact and
 * either a GSTIN or a Udyam number from every seller. Settings only checks the formats, so a
 * business set up earlier can still save its other changes.
 */
export function validateLegal(
  v: LegalValues,
  { required = false }: { required?: boolean } = {},
): LegalErrors {
  const e: LegalErrors = {}
  const gstin = v.gstin.trim().toUpperCase()
  const udyam = v.udyamNumber.trim().toUpperCase()
  if (required && !v.legalName.trim())
    e.legalName = 'Enter the name the business is registered under.'
  if (required && !v.registeredAddress.trim())
    e.registeredAddress = 'Enter the registered address.'
  if (gstin && !GSTIN.test(gstin)) e.gstin = 'Enter the 15-character GSTIN.'
  else if (required && !gstin && !udyam) e.gstin = 'Enter your GSTIN or Udyam number.'
  if (udyam && !UDYAM.test(udyam))
    e.udyamNumber = 'Enter the Udyam number as UDYAM-XX-00-0000000.'
  if (required && !v.grievanceContact.trim())
    e.grievanceContact = 'Say who handles complaints and how to reach them.'
  return e
}

/** `PATCH /business/:id` body: trimmed, with null to clear a field. */
export function legalPayload(v: LegalValues) {
  return {
    legalName: v.legalName.trim() || null,
    registeredAddress: v.registeredAddress.trim() || null,
    gstin: v.gstin.trim().toUpperCase() || null,
    udyamNumber: v.udyamNumber.trim().toUpperCase() || null,
    grievanceContact: v.grievanceContact.trim() || null,
  }
}
