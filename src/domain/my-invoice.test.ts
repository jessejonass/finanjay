import { expect, test } from 'vitest'
import { invoice, item, paycheck } from './fixtures/builders'
import { computeMyInvoice } from './my-invoice'

test('subtracts people and reserved money, and adds back what I covered', () => {
  const result = computeMyInvoice({
    bills: [{ sourceId: 'visa', kind: 'card', amountCents: 10000_00 }],
    invoices: [invoice({ totalCents: 5000_00, carriedOutCents: 1000_00 })],
    paychecks: [paycheck({ items: [item({ amountCents: 500_00, offsetCents: 80_00 })] })],
    standaloneOffsetsCents: [20_00],
  })
  expect(result).toEqual({
    billsCents: 10000_00,
    peopleCents: 5000_00,
    reservedCents: 100_00,
    coveredCents: 1000_00,
    totalCents: 5900_00,
    isIncomplete: false,
  })
})

test('is incomplete while a bill has no amount', () => {
  const result = computeMyInvoice({
    bills: [{ sourceId: 'visa', kind: 'card', amountCents: null }],
    invoices: [invoice({ totalCents: 300_00 })],
    paychecks: [],
    standaloneOffsetsCents: [],
  })
  expect(result).toMatchObject({ billsCents: 0, totalCents: -300_00, isIncomplete: true })
})
