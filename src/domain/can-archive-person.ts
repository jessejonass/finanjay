import type { MonthKey } from './month'
import type { PersonInvoice } from './types'

type ArchiveInput = {
  invoices: PersonInvoice[]
  latestMonth: MonthKey
  hasFutureEntries: boolean
  hasActiveRecurring: boolean
}

export function canArchivePerson({ invoices, latestMonth, hasFutureEntries, hasActiveRecurring }: ArchiveInput): boolean {
  if (hasFutureEntries || hasActiveRecurring) return false
  return !invoices.some(
    ({ month, status, totalCents, carriedOutCents }) =>
      (status === 'open' && totalCents > 0) || (month === latestMonth && carriedOutCents > 0),
  )
}
