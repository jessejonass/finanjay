'use server'

import { loadPersonView } from '@/data/person-view'
import { unwrap } from '@/data/month-view'
import type { Supabase } from '@/data/supabase-server'
import { canArchivePerson } from '@/domain/can-archive-person'
import {
  bankInput,
  billSourceInput,
  personInput,
  removeRegistryInput,
  type BankInput,
  type BillSourceInput,
  type PersonInput,
  type RemoveRegistryInput,
} from '@/domain/inputs'
import { isInUse, userError } from './action-result'
import { runAction } from './run-action'

export async function savePerson(input: PersonInput) {
  return runAction(personInput, input, (db, { id, name }) =>
    id ? db.from('people').update({ name }).eq('id', id) : db.from('people').insert({ name }),
  )
}

export async function saveBillSource(input: BillSourceInput) {
  return runAction(billSourceInput, input, (db, { id, name, kind, color }) =>
    id
      ? db.from('bill_sources').update({ name, color }).eq('id', id)
      : db.rpc('create_bill_source', { p_name: name, p_kind: kind, p_color: color }),
  )
}

export async function saveBank(input: BankInput) {
  return runAction(bankInput, input, (db, { id, name, color }) =>
    id ? db.from('banks').update({ name, color }).eq('id', id) : db.from('banks').insert({ name, color }),
  )
}

async function removePerson(db: Supabase, id: string) {
  const deletion = await db.from('people').delete().eq('id', id)
  if (!isInUse(deletion.error)) return deletion

  const view = await loadPersonView(db, id)
  const latestMonth = view?.months.at(-1)?.month
  if (!view || !latestMonth) return deletion

  const recurring = unwrap(
    await db.from('purchases').select('id').eq('person_id', id).eq('kind', 'recurring').is('end_month', null),
  )
  const isSettled = canArchivePerson({
    latestInvoice: view.invoices.find((invoice) => invoice.month === latestMonth) ?? null,
    hasFutureEntries: view.entries.some((entry) => entry.month > latestMonth),
    hasActiveRecurring: recurring.length > 0,
  })
  if (!isSettled) {
    return userError('Esta pessoa ainda tem valor em aberto, parcelas futuras ou lançamento que se repete.')
  }
  return db.from('people').update({ is_archived: true }).eq('id', id)
}

async function removeBank(db: Supabase, id: string) {
  const deletion = await db.from('banks').delete().eq('id', id)
  return isInUse(deletion.error) ? db.from('banks').update({ is_archived: true }).eq('id', id) : deletion
}

export async function removeRegistryItem(input: RemoveRegistryInput) {
  return runAction(removeRegistryInput, input, async (db, { type, id }) => {
    switch (type) {
      case 'person':
        return removePerson(db, id)
      case 'bank':
        return removeBank(db, id)
      case 'bill_source':
        return db.rpc('remove_bill_source', { p_id: id })
    }
  })
}
