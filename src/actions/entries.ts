'use server'

import {
  createEntryInput,
  deleteEntryInput,
  updateEntryInput,
  type CreateEntryInput,
  type DeleteEntryInput,
  type UpdateEntryInput,
} from '@/domain/inputs'
import { runAction } from './run-action'

export async function createEntry(input: CreateEntryInput) {
  return runAction(createEntryInput, input, (db, data) => {
    const isInstallment = data.kind === 'installment'
    return db.rpc('create_purchase', {
      p_person_id: data.personId,
      p_source_id: data.sourceId,
      p_description: data.description,
      p_kind: data.kind,
      p_amount_cents: data.amountCents,
      p_month: data.month,
      p_installment_number: isInstallment ? data.installmentNumber : null,
      p_installment_total: isInstallment ? data.installmentTotal : null,
    })
  })
}

export async function updateEntry(input: UpdateEntryInput) {
  return runAction(updateEntryInput, input, (db, data) =>
    db.rpc('update_entry', {
      p_entry_id: data.entryId,
      p_scope: data.scope,
      p_source_id: data.sourceId,
      p_description: data.description,
      p_amount_cents: data.amountCents,
    }),
  )
}

export async function deleteEntry(input: DeleteEntryInput) {
  return runAction(deleteEntryInput, input, (db, data) =>
    db.rpc('delete_entry', { p_entry_id: data.entryId, p_scope: data.scope }),
  )
}
