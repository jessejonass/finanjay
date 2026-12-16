import type { Paycheck, PaycheckRow, PaycheckSummary } from './types'

export function computePaycheck(paycheck: Paycheck, myInvoiceCents: number): PaycheckSummary {
  let availableCents = paycheck.amountCents

  const rows = paycheck.items.map((item): PaycheckRow => {
    // With bills still blank my invoice goes negative, which would inflate the paycheck.
    const amountCents = item.kind === 'my_invoice' ? Math.max(0, myInvoiceCents) : item.amountCents
    const row = { ...item, amountCents, availableCents, remainingCents: availableCents - amountCents }
    availableCents = row.remainingCents
    return row
  })

  return { rows, leftoverCents: availableCents, paidCount: rows.filter((row) => row.isPaid).length }
}
