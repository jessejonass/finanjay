'use server'

import { unwrap } from '@/data/month-view'
import {
  idInput,
  itemPaidInput,
  paycheckInput,
  paycheckItemInput,
  reorderInput,
  type IdInput,
  type ItemPaidInput,
  type PaycheckInput,
  type PaycheckItemInput,
  type ReorderInput,
} from '@/domain/inputs'
import { runAction } from './run-action'

function positionAfter(rows: { position: number }[]): number {
  return Math.max(-1, ...rows.map((row) => row.position)) + 1
}

export async function savePaycheck(input: PaycheckInput) {
  return runAction(paycheckInput, input, async (db, { id, month, name, amountCents, repeatsMonthly }) => {
    const row = { name, amount_cents: amountCents, repeats_monthly: repeatsMonthly }
    if (id) return db.from('paychecks').update(row).eq('id', id)

    const siblings = unwrap(await db.from('paychecks').select('position').eq('month', month))
    return db.from('paychecks').insert({ ...row, month, position: positionAfter(siblings) })
  })
}

export async function deletePaycheck(input: IdInput) {
  return runAction(idInput, input, (db, { id }) => db.from('paychecks').delete().eq('id', id))
}

export async function savePaycheckItem(input: PaycheckItemInput) {
  return runAction(paycheckItemInput, input, async (db, { id, paycheckId, month, kind, ...data }) => {
    const isInvoice = kind === 'my_invoice'
    const row = {
      description: data.description,
      bank_id: data.bankId,
      amount_cents: isInvoice ? 0 : data.amountCents,
      offset_cents: isInvoice ? 0 : data.offsetCents,
    }
    if (id) return db.from('paycheck_items').update(row).eq('id', id)

    const siblings = unwrap(await db.from('paycheck_items').select('position').eq('paycheck_id', paycheckId))
    return db.from('paycheck_items').insert({
      ...row,
      paycheck_id: paycheckId,
      month,
      kind,
      position: positionAfter(siblings),
    })
  })
}

export async function deletePaycheckItem(input: IdInput) {
  return runAction(idInput, input, (db, { id }) => db.from('paycheck_items').delete().eq('id', id))
}

export async function setItemPaid(input: ItemPaidInput) {
  return runAction(itemPaidInput, input, (db, { id, isPaid }) =>
    db.from('paycheck_items').update({ is_paid: isPaid }).eq('id', id),
  )
}

export async function reorderItems(input: ReorderInput) {
  return runAction(reorderInput, input, (db, { paycheckId, itemIds }) =>
    db.rpc('reorder_items', { p_paycheck_id: paycheckId, p_item_ids: itemIds }),
  )
}
