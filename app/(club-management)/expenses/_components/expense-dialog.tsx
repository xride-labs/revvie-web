'use client'

import * as React from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/components/ui/sonner'
import { useCreateExpenseMutation, useUpdateExpenseMutation } from '@/features/expenses/api'
import {
  EXPENSE_CATEGORIES,
  equalSplit,
  paiseToRupeesInput,
  rupeesToPaise,
  validateCustomSplits,
  type SplitLine,
} from '@/features/expenses/money'
import type { Expense, ExpenseCategory, UpdateExpenseInput } from '@/features/expenses/schemas'
import type { PickerRider } from '@/features/rider-picker/api'
import { mutationErrorMessage } from '@/features/rides/errors'
import { useAuth } from '@/lib/use-auth'

import { SplitEditor, type SplitMode } from './split-editor'

type DialogState = { mode: 'create' } | { mode: 'edit'; expense: Expense } | null

type FormErrors = { amount?: string; date?: string; splits?: string; badIds?: string[] }

/** yyyy-mm-dd in the browser's zone. */
function todayInput(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Noon local time, so the stored instant stays on the picked calendar day in any zone. */
function dateInputToIso(value: string): string {
  return new Date(`${value}T12:00:00`).toISOString()
}

interface FormState {
  amount: string
  category: ExpenseCategory
  description: string
  date: string
  splitMode: SplitMode
  riders: PickerRider[]
  /** userId -> rupees text (custom mode) */
  shares: Record<string, string>
}

function initial(state: DialogState): FormState {
  if (state?.mode === 'edit') {
    const e = state.expense
    return {
      amount: paiseToRupeesInput(e.amountPaise),
      category: e.category,
      description: e.description ?? '',
      date: todayInput(new Date(e.date)),
      splitMode: 'none',
      riders: [],
      shares: {},
    }
  }
  return {
    amount: '',
    category: 'FUEL',
    description: '',
    date: todayInput(),
    splitMode: 'none',
    riders: [],
    shares: {},
  }
}

/** The messages from the last Save that a change to each field makes out of date. */
const STALE_ERRORS: Partial<Record<keyof FormState, (keyof FormErrors)[]>> = {
  amount: ['amount', 'splits', 'badIds'],
  date: ['date'],
  splitMode: ['splits', 'badIds'],
  riders: ['splits', 'badIds'],
  shares: ['splits', 'badIds'],
}

/**
 * Log or edit an expense. On create the payer can split it with riders (equal shares or custom
 * amounts); each rider gets a split request. On edit only amount (when not split), category,
 * description and date change: the backend does not edit splits.
 */
export function ExpenseDialog({
  state,
  onOpenChange,
}: {
  state: DialogState
  onOpenChange: (open: boolean) => void
}) {
  const open = state !== null
  const { user } = useAuth()
  const [form, setForm] = React.useState<FormState>(() => initial(state))
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [createExpense, { isLoading: creating }] = useCreateExpenseMutation()
  const [updateExpense, { isLoading: updating }] = useUpdateExpenseMutation()

  // Re-initialise whenever a different dialog opens.
  const [shown, setShown] = React.useState<DialogState>(state)
  if (state !== shown) {
    setShown(state)
    setForm(initial(state))
    setErrors({})
  }

  const editing = state?.mode === 'edit' ? state.expense : null
  const amountLocked = !!editing && (editing.splits?.length ?? 0) > 0
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    const stale = STALE_ERRORS[key]
    if (stale) {
      setErrors((current) => {
        const next = { ...current }
        for (const field of stale) delete next[field]
        return next
      })
    }
  }

  const totalPaise = rupeesToPaise(form.amount)

  const buildSplits = (): { splits?: SplitLine[]; error?: string; badIds?: string[] } => {
    if (form.splitMode === 'none' || form.riders.length === 0 || totalPaise === null) return {}
    if (form.splitMode === 'equal') {
      const { each } = equalSplit(totalPaise, form.riders.length)
      if (each <= 0) return { error: 'The amount is too small to split between this many riders.' }
      return { splits: form.riders.map((r) => ({ userId: r.id, amountPaise: each })) }
    }
    const result = validateCustomSplits(
      totalPaise,
      form.riders.map((r) => ({ userId: r.id, amountPaise: rupeesToPaise(form.shares[r.id] ?? '') })),
    )
    return result.ok ? { splits: result.splits } : { error: result.message, badIds: result.badUserIds }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!amountLocked && (totalPaise === null || totalPaise <= 0)) {
      next.amount = 'Enter an amount in rupees, for example 1250 or 1250.50.'
    }
    // The form is `noValidate`, so the input's `max` alone does not stop a typed future date.
    // An older entry already dated ahead can still be saved untouched.
    const keptDate = !!editing && form.date === todayInput(new Date(editing.date))
    if (!form.date) next.date = 'Pick a date.'
    else if (form.date > todayInput() && !keptDate) next.date = 'Pick today or an earlier date.'
    const split = editing ? {} : buildSplits()
    if (!editing && form.splitMode !== 'none' && form.riders.length === 0) {
      next.splits = 'Add at least one rider, or choose "Just me".'
    } else if (split.error) {
      next.splits = split.error
      next.badIds = split.badIds
    }
    setErrors(next)
    if (next.amount || next.date || next.splits) return

    try {
      if (editing) {
        const data: UpdateExpenseInput = {}
        if (!amountLocked && totalPaise !== editing.amountPaise) data.amountPaise = totalPaise!
        if (form.category !== editing.category) data.category = form.category
        if (form.description.trim() !== (editing.description ?? '')) {
          data.description = form.description.trim() || null
        }
        if (form.date !== todayInput(new Date(editing.date))) data.date = dateInputToIso(form.date)
        if (Object.keys(data).length) {
          await updateExpense({ id: editing.id, data }).unwrap()
          toast.success('Expense updated')
        }
      } else {
        await createExpense({
          amountPaise: totalPaise!,
          category: form.category,
          ...(form.description.trim() ? { description: form.description.trim() } : {}),
          date: dateInputToIso(form.date),
          ...(split.splits?.length ? { splits: split.splits } : {}),
        }).unwrap()
        toast.success(
          split.splits?.length
            ? `Expense logged and split with ${split.splits.length} ${split.splits.length === 1 ? 'rider' : 'riders'}`
            : 'Expense logged',
        )
      }
      onOpenChange(false)
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't save the expense. Try again."))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" className="max-h-[calc(100dvh-48px)] overflow-y-auto">
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit expense' : 'Log expense'}</DialogTitle>
            <DialogDescription>
              {editing
                ? 'Splits stay as they are. To change who owes what, delete the expense and log it again.'
                : 'Amounts are in rupees.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Amount (₹)"
              error={errors.amount}
              hint={amountLocked ? "Locked because this expense is split. Riders' shares were worked out from it." : undefined}
            >
              <Input
                inputMode="decimal"
                value={form.amount}
                disabled={amountLocked}
                placeholder="1250"
                onChange={(e) => set('amount', e.target.value)}
              />
            </FormField>
            <FormField label="Date" error={errors.date}>
              <Input
                type="date"
                value={form.date}
                max={todayInput()}
                onChange={(e) => set('date', e.target.value)}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-[7px]">
              <Label htmlFor="expense-category">Category</Label>
              <Select value={form.category} onValueChange={(v) => set('category', v as ExpenseCategory)}>
                <SelectTrigger id="expense-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <FormField label="Description" optional>
              <Input
                value={form.description}
                maxLength={200}
                placeholder="Fuel stop at Hosur"
                onChange={(e) => set('description', e.target.value)}
              />
            </FormField>
          </div>

          {!editing && (
            <SplitEditor
              mode={form.splitMode}
              onModeChange={(m) => set('splitMode', m)}
              riders={form.riders}
              onRidersChange={(r) => set('riders', r)}
              shares={form.shares}
              onSharesChange={(s) => set('shares', s)}
              totalPaise={totalPaise}
              excludeIds={user?.id ? [user.id] : []}
              error={errors.splits}
              badIds={errors.badIds}
            />
          )}

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating || updating} loadingText="Saving">
              {editing ? 'Save changes' : 'Log expense'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
