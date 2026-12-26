import type { ExpenseCategory } from './schemas'

/**
 * Money helpers for expenses. The API stores integer paise; the UI takes rupees. All split
 * maths is in paise so shares always add up to the total exactly.
 */

export const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: 'FUEL', label: 'Fuel' },
  { value: 'SERVICING', label: 'Servicing and repairs' },
  { value: 'FOOD', label: 'Food' },
  { value: 'ACCOMMODATION', label: 'Stay' },
  { value: 'OTHER', label: 'Other' },
]

export function expenseCategoryLabel(category: ExpenseCategory): string {
  return EXPENSE_CATEGORIES.find((c) => c.value === category)?.label ?? 'Other'
}

/** "1,250.50" or "1250" -> 125050 paise. Null for empty, negative or > 2 decimals. */
export function rupeesToPaise(input: string): number | null {
  const clean = input.replace(/[,\s₹]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null
  const [whole, frac = ''] = clean.split('.')
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'))
}

/** 125050 -> "1250.50", 125000 -> "1250" (for refilling an input). */
export function paiseToRupeesInput(paise: number): string {
  const rupees = Math.floor(paise / 100)
  const rest = paise % 100
  return rest === 0 ? String(rupees) : `${rupees}.${String(rest).padStart(2, '0')}`
}

/** ₹1,250.50 / ₹1,250 */
export function formatPaise(paise: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100)
}

/**
 * Split `totalPaise` equally between you and `others` riders. Each rider owes the same
 * whole-paise share; any remainder stays with you (the payer), so riders never owe more than
 * an equal share. Returns each rider's share and yours.
 */
export function equalSplit(totalPaise: number, others: number): { each: number; yours: number } {
  if (others <= 0 || totalPaise <= 0) return { each: 0, yours: Math.max(0, totalPaise) }
  const people = others + 1
  const each = Math.floor(totalPaise / people)
  return { each, yours: totalPaise - each * others }
}

export interface SplitLine {
  userId: string
  amountPaise: number
}

/** Checks custom shares against the backend rules (positive, total not above the expense). */
export function validateCustomSplits(
  totalPaise: number,
  lines: { userId: string; amountPaise: number | null }[],
): { ok: true; splits: SplitLine[]; yours: number } | { ok: false; message: string; badUserIds: string[] } {
  const bad = lines.filter((l) => l.amountPaise === null || l.amountPaise <= 0).map((l) => l.userId)
  if (bad.length) {
    return { ok: false, message: 'Enter an amount above ₹0 for every rider.', badUserIds: bad }
  }
  const splits = lines.map((l) => ({ userId: l.userId, amountPaise: l.amountPaise as number }))
  const sum = splits.reduce((s, l) => s + l.amountPaise, 0)
  if (sum > totalPaise) {
    return {
      ok: false,
      message: `Shares add up to ${formatPaise(sum)}, more than the ${formatPaise(totalPaise)} expense.`,
      badUserIds: [],
    }
  }
  return { ok: true, splits, yours: totalPaise - sum }
}
