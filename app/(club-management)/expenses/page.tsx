import type { Metadata } from 'next'

import { ExpensesConsole } from './_components/expenses-console'

export const metadata: Metadata = { title: 'Expenses' }

export default function ExpensesPage() {
  return <ExpensesConsole />
}
