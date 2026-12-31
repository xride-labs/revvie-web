'use client'

import * as React from 'react'

import { FieldMessage } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { equalSplit, formatPaise, rupeesToPaise } from '@/features/expenses/money'
import { ChoiceGroup } from '@/features/form-controls/choice-group'
import type { PickerRider } from '@/features/rider-picker/api'
import { RiderPicker } from '@/features/rider-picker/rider-picker'

export type SplitMode = 'none' | 'equal' | 'custom'

/** Practical cap for one form; the backend has no hard limit. */
const MAX_SPLIT_RIDERS = 20

/**
 * Who shares this expense. Equal: every rider owes the same whole-paise share and you cover the
 * leftover paise. Custom: type each rider's share; the rest is yours. A live breakdown shows
 * exactly what each person will be asked for before saving.
 */
export function SplitEditor({
  mode,
  onModeChange,
  riders,
  onRidersChange,
  shares,
  onSharesChange,
  totalPaise,
  excludeIds,
  error,
  badIds = [],
}: {
  mode: SplitMode
  onModeChange: (mode: SplitMode) => void
  riders: PickerRider[]
  onRidersChange: (riders: PickerRider[]) => void
  shares: Record<string, string>
  onSharesChange: (shares: Record<string, string>) => void
  totalPaise: number | null
  excludeIds: string[]
  error?: string
  badIds?: string[]
}) {
  const total = totalPaise ?? 0
  const equal = equalSplit(total, riders.length)
  const customSum = riders.reduce((s, r) => s + (rupeesToPaise(shares[r.id] ?? '') ?? 0), 0)
  const yours = mode === 'equal' ? equal.yours : total - customSum

  return (
    <fieldset className="flex flex-col gap-4 border-t border-hairline pt-5">
      <legend className="sr-only">Split</legend>
      <div className="flex flex-col gap-[7px]">
        <Label id="split-mode-label">Who pays</Label>
        <ChoiceGroup
          name="split-mode"
          labelledBy="split-mode-label"
          value={mode}
          onChange={onModeChange}
          options={[
            { value: 'none', label: 'Just me' },
            { value: 'equal', label: 'Split equally' },
            { value: 'custom', label: 'Custom amounts' },
          ]}
        />
      </div>

      {mode !== 'none' && (
        <>
          <RiderPicker
            label="Add riders to split with"
            selected={riders}
            onChange={onRidersChange}
            excludeIds={excludeIds}
            max={MAX_SPLIT_RIDERS}
          />

          {riders.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="type-label text-text-muted">Breakdown</p>
              <ul className="divide-y divide-hairline rounded-sm bg-elevated" aria-label="Who owes what">
                {riders.map((r) => {
                  const name = r.name ?? r.username ?? 'Rider'
                  const invalid = badIds.includes(r.id)
                  return (
                    <li key={r.id} className="flex min-h-12 items-center gap-3 px-3.5 py-1.5">
                      <span className="min-w-0 flex-1 type-body-dense truncate text-text-primary">
                        {name} owes
                      </span>
                      {mode === 'equal' ? (
                        <span className="type-metric-sm text-text-primary">
                          {totalPaise ? formatPaise(equal.each) : '—'}
                        </span>
                      ) : (
                        <Input
                          aria-label={`${name}'s share in rupees`}
                          aria-invalid={invalid || undefined}
                          inputMode="decimal"
                          placeholder="0"
                          value={shares[r.id] ?? ''}
                          onChange={(e) => onSharesChange({ ...shares, [r.id]: e.target.value })}
                          className="w-32 text-right tabular-nums"
                        />
                      )}
                    </li>
                  )
                })}
                <li className="flex min-h-12 items-center gap-3 px-3.5 py-1.5">
                  <span className="min-w-0 flex-1 type-body-dense text-text-secondary">Your share</span>
                  <span
                    className={
                      yours < 0 ? 'type-metric-sm text-error-text' : 'type-metric-sm text-text-primary'
                    }
                  >
                    {totalPaise ? formatPaise(Math.max(0, yours)) : '—'}
                  </span>
                </li>
              </ul>
              {mode === 'equal' && !!totalPaise && equal.yours !== equal.each && (
                <FieldMessage>
                  {formatPaise(total)} doesn&apos;t divide evenly, so you cover the extra{' '}
                  {formatPaise(equal.yours - equal.each)}.
                </FieldMessage>
              )}
              {/* After Save the error below says the same thing, with both totals. */}
              {mode === 'custom' && yours < 0 && !error && (
                <FieldMessage error>
                  Shares are {formatPaise(-yours)} more than the expense.
                </FieldMessage>
              )}
            </div>
          )}
          <FieldMessage>Each rider gets a split request in the Revvie app.</FieldMessage>
        </>
      )}
      {error && <FieldMessage error>{error}</FieldMessage>}
    </fieldset>
  )
}
