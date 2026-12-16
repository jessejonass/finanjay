import { sumBy } from './sum'
import type { Bill, MyInvoice, Paycheck, PersonInvoice } from './types'

type MyInvoiceInput = {
  bills: Bill[]
  invoices: PersonInvoice[]
  paychecks: Paycheck[]
  standaloneOffsetsCents: number[]
}

export function computeMyInvoice({ bills, invoices, paychecks, standaloneOffsetsCents }: MyInvoiceInput): MyInvoice {
  const billsCents = sumBy(bills, (bill) => bill.amountCents ?? 0)
  const peopleCents = sumBy(invoices, (invoice) => invoice.totalCents)
  const coveredCents = sumBy(invoices, (invoice) => invoice.carriedOutCents)
  const reservedCents =
    sumBy(paychecks, (paycheck) => sumBy(paycheck.items, (item) => item.offsetCents)) +
    sumBy(standaloneOffsetsCents, (cents) => cents)

  return {
    billsCents,
    peopleCents,
    reservedCents,
    coveredCents,
    totalCents: billsCents - peopleCents - reservedCents + coveredCents,
    isIncomplete: bills.some((bill) => bill.amountCents === null),
  }
}
