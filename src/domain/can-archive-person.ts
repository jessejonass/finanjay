import type { PersonInvoice } from './types'

type ArchiveInput = {
  latestInvoice: PersonInvoice | null
  hasFutureEntries: boolean
  hasActiveRecurring: boolean
}

export function canArchivePerson({ latestInvoice, hasFutureEntries, hasActiveRecurring }: ArchiveInput): boolean {
  if (hasFutureEntries || hasActiveRecurring) return false
  return latestInvoice === null || latestInvoice.status === 'paid' || latestInvoice.totalCents === 0
}
