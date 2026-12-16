import { expect, test } from 'vitest'
import { item, myInvoiceItem, paycheck } from './fixtures/builders'
import { computePaycheck } from './paycheck'

const rent = item({ amountCents: 300_00, isPaid: true })
const food = item({ amountCents: 200_00 })
const fun = item({ amountCents: 600_00 })

function cascade(items: (typeof rent)[]) {
  const summary = computePaycheck(paycheck({ amountCents: 1000_00, items }), 0)
  return summary.rows.map((row) => [row.availableCents, row.remainingCents])
}

test('makes each remaining value the next available one', () => {
  expect(cascade([rent, food, fun])).toEqual([[1000_00, 700_00], [700_00, 500_00], [500_00, -100_00]])
})

test('recalculates every row when items are reordered or removed', () => {
  expect(cascade([fun, rent, food])).toEqual([[1000_00, 400_00], [400_00, 100_00], [100_00, -100_00]])
  expect(cascade([rent, fun])).toEqual([[1000_00, 700_00], [700_00, 100_00]])
})

test('reports the leftover and how many items are paid', () => {
  expect(computePaycheck(paycheck({ amountCents: 1000_00, items: [rent, food] }), 0)).toMatchObject({
    leftoverCents: 500_00,
    paidCount: 1,
  })
})

test('leaves the whole amount when there are no items', () => {
  expect(computePaycheck(paycheck({ amountCents: 1950_00 }), 0)).toEqual({
    rows: [],
    leftoverCents: 1950_00,
    paidCount: 0,
  })
})

test('fills the invoice item with my invoice, never with a negative value', () => {
  const source = paycheck({ amountCents: 1000_00, items: [myInvoiceItem()] })
  expect(computePaycheck(source, 400_00).rows[0]).toMatchObject({ amountCents: 400_00, remainingCents: 600_00 })
  expect(computePaycheck(source, -400_00).rows[0]).toMatchObject({ amountCents: 0, remainingCents: 1000_00 })
})
