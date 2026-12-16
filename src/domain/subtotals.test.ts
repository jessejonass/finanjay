import { expect, test } from 'vitest'
import { subtotalsBy } from './subtotals'

test('adds up each group, keeping the order of appearance', () => {
  const rows = [
    { bank: 'c6', cents: 10 },
    { bank: null, cents: 5 },
    { bank: 'c6', cents: 20 },
  ]
  expect(subtotalsBy(rows, (row) => row.bank, (row) => row.cents)).toEqual([
    { key: 'c6', totalCents: 30 },
    { key: null, totalCents: 5 },
  ])
})
