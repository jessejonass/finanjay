import { expect, test } from 'vitest'
import { canCloseMonth } from './can-close-month'
import { invoice } from './fixtures/builders'

test('waits until every invoice with a value has a status', () => {
  expect(canCloseMonth([invoice({ status: 'paid' }), invoice({ status: 'open' })])).toBe(false)
})

test('closes with paid, unpaid, partial and empty invoices', () => {
  expect(
    canCloseMonth([
      invoice({ status: 'paid' }),
      invoice({ status: 'unpaid' }),
      invoice({ status: 'partial', paidCents: 1 }),
      invoice({ status: 'open', totalCents: 0 }),
    ]),
  ).toBe(true)
})
