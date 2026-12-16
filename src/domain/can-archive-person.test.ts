import { expect, test } from 'vitest'
import { canArchivePerson } from './can-archive-person'
import { invoice } from './fixtures/builders'

const settled = { invoices: [], latestMonth: '2027-01', hasFutureEntries: false, hasActiveRecurring: false }

test('allows archiving someone who owes nothing', () => {
  expect(canArchivePerson(settled)).toBe(true)
  expect(canArchivePerson({ ...settled, invoices: [invoice({ status: 'paid' }), invoice({ totalCents: 0 })] })).toBe(true)
})

test('blocks archiving with an open invoice in any month', () => {
  expect(canArchivePerson({ ...settled, invoices: [invoice({ month: '2026-12', status: 'open' })] })).toBe(false)
})

test('blocks archiving while debt leaves the latest month', () => {
  const unpaid = { status: 'unpaid', carriedOutCents: 1000_00 } as const
  expect(canArchivePerson({ ...settled, invoices: [invoice({ ...unpaid, month: '2027-01' })] })).toBe(false)
  // An older unpaid balance is part of the next invoice, which was paid.
  expect(
    canArchivePerson({
      ...settled,
      invoices: [invoice({ ...unpaid, month: '2026-12' }), invoice({ month: '2027-01', status: 'paid' })],
    }),
  ).toBe(true)
})

test('blocks archiving while there is something still to be charged', () => {
  expect(canArchivePerson({ ...settled, hasFutureEntries: true })).toBe(false)
  expect(canArchivePerson({ ...settled, hasActiveRecurring: true })).toBe(false)
})
