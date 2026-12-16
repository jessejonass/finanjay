import { expect, test } from 'vitest'
import { entry } from './fixtures/builders'
import { resolvePersonInvoices } from './person-invoices'
import type { InvoiceRecord } from './types'

const MONTHS = ['2026-12', '2027-01', '2027-02']

function record(month: string, status: InvoiceRecord['status'], paidCents: number | null = null): InvoiceRecord {
  return { personId: 'ana', month, status, paidCents }
}

function resolve(records: InvoiceRecord[], amountCents = 1000_00) {
  return resolvePersonInvoices(MONTHS, [entry({ amountCents })], records)
}

test('sums the entries of each person in the month', () => {
  const invoices = resolvePersonInvoices(
    ['2026-12'],
    [entry({ amountCents: 10_00 }), entry({ amountCents: 5_50 }), entry({ personId: 'bia', amountCents: 3_00 })],
    [],
  )
  expect(invoices.map((i) => [i.personId, i.totalCents, i.status])).toEqual([
    ['ana', 15_50, 'open'],
    ['bia', 3_00, 'open'],
  ])
})

test('carries nothing while open or after being paid', () => {
  for (const status of ['open', 'paid'] as const) {
    const invoices = resolve([record('2026-12', status)])
    expect(invoices).toHaveLength(1)
    expect(invoices[0].carriedOutCents).toBe(0)
  }
})

test('carries the whole unpaid invoice into a month without entries', () => {
  const january = resolve([record('2026-12', 'unpaid')]).find((i) => i.month === '2027-01')
  expect(january).toMatchObject({ entriesCents: 0, carriedInCents: 1000_00, totalCents: 1000_00, status: 'open' })
})

test('carries only what is left of a partial payment', () => {
  const [december] = resolve([record('2026-12', 'partial', 600_00)])
  expect(december.carriedOutCents).toBe(400_00)
})

test('accumulates debt across months and the year boundary', () => {
  const invoices = resolvePersonInvoices(
    MONTHS,
    [entry({ amountCents: 1000_00 }), entry({ month: '2027-01', amountCents: 1000_00 })],
    [record('2026-12', 'unpaid'), record('2027-01', 'unpaid')],
  )
  expect(invoices.find((i) => i.month === '2027-02')?.carriedInCents).toBe(2000_00)
})

test('reopens a paid invoice when its total grows past what was paid', () => {
  const [grown] = resolve([record('2026-12', 'paid', 250_00)], 350_00)
  expect(grown).toMatchObject({ status: 'open', paidCents: 250_00, carriedOutCents: 0 })

  const [same] = resolve([record('2026-12', 'paid', 350_00)], 350_00)
  expect(same.status).toBe('paid')
  const [smaller] = resolve([record('2026-12', 'paid', 350_00)], 100_00)
  expect(smaller.status).toBe('paid')
})

test('reopens a paid invoice when debt arrives from a corrected month', () => {
  const invoices = resolvePersonInvoices(
    MONTHS,
    [entry({ amountCents: 1000_00 }), entry({ month: '2027-01', amountCents: 200_00 })],
    [record('2026-12', 'unpaid'), record('2027-01', 'paid', 200_00)],
  )
  expect(invoices.find((i) => i.month === '2027-01')).toMatchObject({ status: 'open', totalCents: 1200_00 })
})

test('never carries a negative debt when the total drops below what was paid', () => {
  const [december] = resolve([record('2026-12', 'partial', 600_00)], 500_00)
  expect(december.carriedOutCents).toBe(0)
})
