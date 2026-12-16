import { expect, test } from 'vitest'
import { entry, myInvoiceItem, paycheck } from './fixtures/builders'
import { december } from './fixtures/december'
import { summarizeMonth } from './month-summary'
import type { MonthInput } from './types'

test('adds up a full month', () => {
  const summary = summarizeMonth(december)

  expect(summary.myInvoice).toEqual({
    billsCents: 4750_50,
    peopleCents: 2050_50,
    reservedCents: 500_00,
    coveredCents: 0,
    totalCents: 2200_00,
    isIncomplete: false,
  })
  expect(summary.invoices.map((i) => i.totalCents)).toEqual([871_30, 639_00, 411_20, 129_00])
  expect(summary.paychecks.map((p) => p.leftoverCents)).toEqual([0, -50_25])
  expect(summary.paychecks.map((p) => p.paidCount)).toEqual([3, 0])
  expect(summary.paychecks[1].rows[0]).toMatchObject({
    amountCents: 2200_00,
    availableCents: 3000_00,
    remainingCents: 800_00,
  })
  expect(summary.warnings).toEqual([
    { type: 'card_exceeded', sourceId: 'elo', billCents: 400_00, peopleCents: 441_50 },
  ])
})

function monthInput(overrides: Partial<MonthInput> = {}): MonthInput {
  return {
    month: '2026-12',
    months: ['2026-12'],
    entries: [],
    records: [],
    bills: [{ sourceId: 'visa', kind: 'card', amountCents: 10000_00 }],
    paychecks: [paycheck({ items: [myInvoiceItem()] })],
    standaloneOffsetsCents: [],
    ...overrides,
  }
}

test('covers an unpaid debt this month and gets it back in the next one', () => {
  const months = ['2026-12', '2027-01']
  const entries = months.flatMap((month) => [
    entry({ month, personId: 'maria', amountCents: 1000_00 }),
    entry({ month, personId: 'joao', amountCents: 4000_00 }),
  ])
  const records = [
    { personId: 'maria', month: '2026-12', status: 'unpaid' as const, paidCents: null },
    { personId: 'joao', month: '2026-12', status: 'paid' as const, paidCents: null },
  ]

  const first = summarizeMonth(monthInput({ entries, records, months: ['2026-12'] }))
  const second = summarizeMonth(monthInput({ entries, records, months, month: '2027-01' }))

  expect(first.myInvoice).toMatchObject({ peopleCents: 5000_00, coveredCents: 1000_00, totalCents: 6000_00 })
  expect(second.myInvoice).toMatchObject({ peopleCents: 6000_00, coveredCents: 0, totalCents: 4000_00 })
})

test('counts money lent by PIX without any bill warning', () => {
  const summary = summarizeMonth(
    monthInput({ entries: [entry({ sourceId: 'pix', sourceKind: 'no_bill', amountCents: 50_00 })] }),
  )
  expect(summary.myInvoice).toMatchObject({ peopleCents: 50_00, isIncomplete: false })
  expect(summary.warnings).toEqual([])
})

test('warns about a blank bill', () => {
  const summary = summarizeMonth(monthInput({ bills: [{ sourceId: 'visa', kind: 'card', amountCents: null }] }))
  expect(summary.myInvoice.isIncomplete).toBe(true)
  expect(summary.warnings).toEqual([{ type: 'bill_missing', sourceId: 'visa' }])
})

test('warns about a card that has entries but no bill in the month', () => {
  const summary = summarizeMonth(monthInput({ entries: [entry({ sourceId: 'master' })] }))
  expect(summary.myInvoice.isIncomplete).toBe(true)
  expect(summary.warnings).toEqual([{ type: 'bill_missing', sourceId: 'master' }])
  expect(summary.bills).toContainEqual({ sourceId: 'master', kind: 'card', amountCents: null })
})

test('warns about last month invoices still open, ignoring empty ones', () => {
  const summary = summarizeMonth(
    monthInput({
      month: '2027-01',
      months: ['2026-12', '2027-01'],
      entries: [entry({ personId: 'ana' }), entry({ personId: 'bia', amountCents: 0 })],
    }),
  )
  expect(summary.warnings).toEqual([{ type: 'previous_open', personIds: ['ana'] }])
})

test('warns when my invoice is not in any paycheck', () => {
  const summary = summarizeMonth(monthInput({ paychecks: [paycheck()] }))
  expect(summary.warnings).toEqual([{ type: 'my_invoice_unassigned' }])
})
