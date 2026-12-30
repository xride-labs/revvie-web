'use client'

import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { LegalErrors, LegalValues } from '@/features/business/legal'

/** Seller details, as asked for in business setup and edited in settings. */
export function LegalFields({
  idPrefix,
  values,
  errors,
  onChange,
}: {
  /** Inputs get `<idPrefix>-<field>`, so the form can focus the first mistake. */
  idPrefix: string
  values: LegalValues
  errors: LegalErrors
  onChange: (patch: Partial<LegalValues>) => void
}) {
  return (
    <>
      <FormField label="Legal name" error={errors.legalName}>
        <Input
          id={`${idPrefix}-legalName`}
          autoComplete="organization"
          maxLength={200}
          value={values.legalName}
          onChange={(e) => onChange({ legalName: e.target.value })}
        />
      </FormField>
      <FormField label="Registered address" error={errors.registeredAddress}>
        <Textarea
          id={`${idPrefix}-registeredAddress`}
          rows={3}
          maxLength={500}
          value={values.registeredAddress}
          onChange={(e) => onChange({ registeredAddress: e.target.value })}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="GSTIN" error={errors.gstin} hint="A GSTIN or a Udyam number.">
          <Input
            id={`${idPrefix}-gstin`}
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={15}
            className="uppercase"
            value={values.gstin}
            onChange={(e) => onChange({ gstin: e.target.value })}
          />
        </FormField>
        <FormField label="Udyam number" error={errors.udyamNumber}>
          <Input
            id={`${idPrefix}-udyamNumber`}
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={19}
            className="uppercase"
            placeholder="UDYAM-XX-00-0000000"
            value={values.udyamNumber}
            onChange={(e) => onChange({ udyamNumber: e.target.value })}
          />
        </FormField>
      </div>
      <FormField
        label="Grievance contact"
        error={errors.grievanceContact}
        hint="Name, and a phone number or email, for complaints."
      >
        <Input
          id={`${idPrefix}-grievanceContact`}
          maxLength={300}
          value={values.grievanceContact}
          onChange={(e) => onChange({ grievanceContact: e.target.value })}
        />
      </FormField>
    </>
  )
}
