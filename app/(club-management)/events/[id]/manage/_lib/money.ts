import { formatRupees } from '@/features/events/event-draft'

/** An amount of money. `formatRupees` calls zero "Free", which is wrong for what is owed. */
export function rupees(amount: number | null | undefined): string {
  return amount ? formatRupees(amount) : '₹0'
}
