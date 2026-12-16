import { addMonths } from './month'
import { computeMyInvoice } from './my-invoice'
import { computePaycheck } from './paycheck'
import { resolvePersonInvoices } from './person-invoices'
import type { Bill, Entry, MonthInput, MonthSummary } from './types'
import { findWarnings } from './warnings'

/** A source used this month without a bill row would silently lower my invoice. */
function withMissingBills(bills: Bill[], entries: Entry[]): Bill[] {
  const missing = new Map<string, Bill>()
  for (const { sourceId, sourceKind } of entries) {
    if (sourceKind === 'no_bill' || bills.some((bill) => bill.sourceId === sourceId)) continue
    missing.set(sourceId, { sourceId, kind: sourceKind, amountCents: null })
  }
  return [...bills, ...missing.values()]
}

export function summarizeMonth(input: MonthInput): MonthSummary {
  const { month, paychecks, standaloneOffsetsCents } = input
  const entries = input.entries.filter((entry) => entry.month === month)
  const bills = withMissingBills(input.bills, entries)

  const allInvoices = resolvePersonInvoices(input.months, input.entries, input.records)
  const invoices = allInvoices.filter((invoice) => invoice.month === month)
  const previousInvoices = allInvoices.filter((invoice) => invoice.month === addMonths(month, -1))

  const myInvoice = computeMyInvoice({ bills, invoices, paychecks, standaloneOffsetsCents })

  return {
    myInvoice,
    bills,
    invoices,
    paychecks: paychecks.map((paycheck) => computePaycheck(paycheck, myInvoice.totalCents)),
    warnings: findWarnings({ bills, entries, previousInvoices, paychecks }),
  }
}
