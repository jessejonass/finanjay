import { expect, test } from 'vitest'
import { canArchivePerson } from './can-archive-person'
import { invoice } from './fixtures/builders'

const settled = { latestInvoice: null, hasFutureEntries: false, hasActiveRecurring: false }

test('allows archiving someone who owes nothing', () => {
  expect(canArchivePerson(settled)).toBe(true)
  expect(canArchivePerson({ ...settled, latestInvoice: invoice({ status: 'paid' }) })).toBe(true)
  expect(canArchivePerson({ ...settled, latestInvoice: invoice({ totalCents: 0 }) })).toBe(true)
})

test.each(['open', 'unpaid', 'partial'] as const)('blocks archiving with an invoice %s', (status) => {
  expect(canArchivePerson({ ...settled, latestInvoice: invoice({ status }) })).toBe(false)
})

test('blocks archiving while there is something still to be charged', () => {
  expect(canArchivePerson({ ...settled, hasFutureEntries: true })).toBe(false)
  expect(canArchivePerson({ ...settled, hasActiveRecurring: true })).toBe(false)
})
