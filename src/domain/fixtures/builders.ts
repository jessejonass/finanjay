import type { Entry, Paycheck, PaycheckItem, PersonInvoice } from '../types'

let nextId = 0
const id = () => `id-${++nextId}`

export function entry(overrides: Partial<Entry> = {}): Entry {
  return {
    id: id(),
    personId: 'ana',
    month: '2026-12',
    sourceId: 'visa',
    sourceKind: 'card',
    description: 'Compra',
    amountCents: 100_00,
    installmentNumber: null,
    installmentTotal: null,
    ...overrides,
  }
}

export function item(overrides: Partial<PaycheckItem> = {}): PaycheckItem {
  return {
    id: id(),
    kind: 'regular',
    description: 'Item',
    bankId: null,
    amountCents: 100_00,
    offsetCents: 0,
    isPaid: false,
    ...overrides,
  }
}

export function myInvoiceItem(): PaycheckItem {
  return item({ kind: 'my_invoice', description: 'Fatura', amountCents: 0 })
}

export function paycheck(overrides: Partial<Paycheck> = {}): Paycheck {
  return { id: id(), name: 'Mensal', amountCents: 1000_00, items: [], ...overrides }
}

export function invoice(overrides: Partial<PersonInvoice> = {}): PersonInvoice {
  return {
    personId: 'ana',
    month: '2026-12',
    status: 'open',
    paidCents: null,
    entriesCents: 1000_00,
    carriedInCents: 0,
    totalCents: 1000_00,
    carriedOutCents: 0,
    ...overrides,
  }
}
