import type { PersonInvoice } from './types'

export function canCloseMonth(invoices: PersonInvoice[]): boolean {
  return invoices.every((invoice) => invoice.status !== 'open' || invoice.totalCents === 0)
}
