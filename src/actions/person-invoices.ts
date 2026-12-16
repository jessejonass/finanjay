'use server'

import { invoiceOf, loadPersonView } from '@/data/person-view'
import { invoiceStatusInput, type InvoiceStatusInput } from '@/domain/inputs'
import { formatCents } from '@/domain/money'
import { userError } from './action-result'
import { runAction } from './run-action'

export async function setInvoiceStatus(input: InvoiceStatusInput) {
  return runAction(invoiceStatusInput, input, async (db, { personId, month, status, paidCents = 0 }) => {
    const view = await loadPersonView(db, personId)
    const totalCents = (view && invoiceOf(view, month)?.totalCents) ?? 0
    if (status === 'partial' && (paidCents <= 0 || paidCents >= totalCents)) {
      return userError(`O valor pago precisa ser maior que zero e menor que ${formatCents(totalCents)}.`)
    }
    const paid = { open: null, unpaid: null, partial: paidCents, paid: totalCents }[status]
    return db
      .from('person_invoices')
      .upsert(
        { person_id: personId, month, status, paid_cents: paid },
        { onConflict: 'user_id,person_id,month' },
      )
  })
}
