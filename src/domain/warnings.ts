import { sumBy } from './sum'
import type { Bill, Entry, Paycheck, PersonInvoice, Warning } from './types'

type WarningInput = {
  bills: Bill[]
  entries: Entry[]
  previousInvoices: PersonInvoice[]
  paychecks: Paycheck[]
}

export function findWarnings({ bills, entries, previousInvoices, paychecks }: WarningInput): Warning[] {
  const warnings: Warning[] = []

  for (const { sourceId, kind, amountCents } of bills) {
    if (amountCents === null) {
      warnings.push({ type: 'bill_missing', sourceId })
      continue
    }
    const peopleCents = sumBy(entries.filter((entry) => entry.sourceId === sourceId), (entry) => entry.amountCents)
    if (kind === 'card' && peopleCents > amountCents) {
      warnings.push({ type: 'card_exceeded', sourceId, billCents: amountCents, peopleCents })
    }
  }

  const openPersonIds = previousInvoices
    .filter((invoice) => invoice.status === 'open' && invoice.totalCents > 0)
    .map((invoice) => invoice.personId)
  if (openPersonIds.length > 0) warnings.push({ type: 'previous_open', personIds: openPersonIds })

  const isAssigned = paychecks.some((paycheck) => paycheck.items.some((item) => item.kind === 'my_invoice'))
  if (!isAssigned) warnings.push({ type: 'my_invoice_unassigned' })

  return warnings
}
