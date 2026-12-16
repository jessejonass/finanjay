'use server'

import {
  billAmountInput,
  idInput,
  standaloneOffsetInput,
  type BillAmountInput,
  type IdInput,
  type StandaloneOffsetInput,
} from '@/domain/inputs'
import { runAction } from './run-action'

export async function setBillAmount(input: BillAmountInput) {
  return runAction(billAmountInput, input, (db, { month, sourceId, amountCents }) =>
    db
      .from('monthly_bills')
      .upsert({ month, source_id: sourceId, amount_cents: amountCents }, { onConflict: 'user_id,month,source_id' }),
  )
}

export async function saveStandaloneOffset(input: StandaloneOffsetInput) {
  return runAction(standaloneOffsetInput, input, (db, { id, month, description, amountCents }) => {
    const row = { description, amount_cents: amountCents }
    return id
      ? db.from('standalone_offsets').update(row).eq('id', id)
      : db.from('standalone_offsets').insert({ ...row, month })
  })
}

export async function deleteStandaloneOffset(input: IdInput) {
  return runAction(idInput, input, (db, { id }) => db.from('standalone_offsets').delete().eq('id', id))
}
