'use client'

import { useState } from 'react'
import { deletePaycheckItem, reorderItems, savePaycheckItem } from '@/actions/paychecks'
import { INVALID_MONEY } from '@/components/form'
import { useAction } from '@/components/use-action'
import type { Bank, MonthPaycheck } from '@/data/month-view'
import { formatCents, parseMoneyToCents } from '@/domain/money'
import type { MonthKey } from '@/domain/month'
import type { PaycheckItem } from '@/domain/types'

const MY_INVOICE = 'Minha fatura'

export type ItemFormOptions = {
  month: MonthKey
  paycheck: MonthPaycheck
  banks: Bank[]
  canAddInvoice: boolean
  item?: PaycheckItem
  onDone: () => void
}

export function useItemForm({ month, paycheck, item, onDone }: ItemFormOptions) {
  const [values, setValues] = useState({
    isInvoice: item?.kind === 'my_invoice',
    description: item?.description ?? '',
    amount: item ? formatCents(item.amountCents) : '',
    offset: item && item.offsetCents > 0 ? formatCents(item.offsetCents) : '',
    bankId: item?.bankId ?? '',
  })
  const save = useAction(savePaycheckItem, onDone)
  const removal = useAction(deletePaycheckItem, onDone)
  const reorder = useAction(reorderItems)

  const itemIds = paycheck.items.map((row) => row.id)
  const index = item ? itemIds.indexOf(item.id) : -1

  function submit() {
    const { isInvoice, bankId } = values
    const amountCents = isInvoice ? 0 : parseMoneyToCents(values.amount)
    const offsetCents = isInvoice || values.offset.trim() === '' ? 0 : parseMoneyToCents(values.offset)
    if (amountCents === null || offsetCents === null) return save.setError(INVALID_MONEY)

    save.run({
      id: item?.id,
      paycheckId: paycheck.id,
      month,
      kind: isInvoice ? 'my_invoice' : 'regular',
      description: isInvoice ? MY_INVOICE : values.description,
      bankId: bankId || null,
      amountCents,
      offsetCents,
    })
  }

  function move(step: -1 | 1) {
    const next = itemIds.with(index, itemIds[index + step]).with(index + step, itemIds[index])
    reorder.run({ paycheckId: paycheck.id, itemIds: next })
  }

  return {
    values,
    set: (changes: Partial<typeof values>) => setValues((current) => ({ ...current, ...changes })),
    submit,
    remove: () => item && removal.run({ id: item.id }),
    move,
    canMoveUp: index > 0,
    canMoveDown: index >= 0 && index < itemIds.length - 1,
    isPending: save.isPending || removal.isPending || reorder.isPending,
    error: save.error ?? removal.error ?? reorder.error,
  }
}
