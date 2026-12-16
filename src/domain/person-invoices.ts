import type { MonthKey } from './month'
import { sumBy } from './sum'
import type { Entry, InvoiceRecord, InvoiceStatus, PersonInvoice } from './types'

function carriedOut(status: InvoiceStatus, totalCents: number, paidCents: number | null): number {
  if (status === 'unpaid') return totalCents
  // Editing entries can drop the total below what was already paid.
  if (status === 'partial') return Math.max(0, totalCents - (paidCents ?? 0))
  return 0
}

/** Something added after the payment means the invoice is not settled anymore. */
function currentStatus(record: InvoiceRecord | undefined, totalCents: number): InvoiceStatus {
  if (!record) return 'open'
  const hasGrown = record.status === 'paid' && record.paidCents !== null && totalCents > record.paidCents
  return hasGrown ? 'open' : record.status
}

/** Walks the months in order, since each unpaid balance becomes part of the next invoice. */
export function resolvePersonInvoices(
  months: MonthKey[],
  entries: Entry[],
  records: InvoiceRecord[],
): PersonInvoice[] {
  const personIds = [...new Set(entries.map((entry) => entry.personId))]
  const sortedMonths = [...months].sort()

  return personIds.flatMap((personId) => {
    const invoices: PersonInvoice[] = []
    let carriedInCents = 0

    for (const month of sortedMonths) {
      const own = entries.filter((entry) => entry.personId === personId && entry.month === month)
      if (own.length === 0 && carriedInCents === 0) continue

      const record = records.find((item) => item.personId === personId && item.month === month)
      const paidCents = record?.paidCents ?? null
      const entriesCents = sumBy(own, (entry) => entry.amountCents)
      const totalCents = entriesCents + carriedInCents
      const status = currentStatus(record, totalCents)
      const carriedOutCents = carriedOut(status, totalCents, paidCents)

      invoices.push({ personId, month, status, paidCents, entriesCents, carriedInCents, totalCents, carriedOutCents })
      carriedInCents = carriedOutCents
    }
    return invoices
  })
}
