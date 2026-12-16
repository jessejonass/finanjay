import { expect, test } from 'vitest'
import { z } from 'zod'
import { buildMonthView } from '@/data/month-view'
import { buildPersonView } from '@/data/person-view'
import { demoHistory, demoMonths } from './demo-account'

const viewOf = (month: string) => buildMonthView(month, demoHistory, demoMonths[month])!

test('tells a story across three months, with only the last one open', () => {
  expect(demoHistory.months).toEqual([
    { month: '2026-10', isClosed: true },
    { month: '2026-11', isClosed: true },
    { month: '2026-12', isClosed: false },
  ])
  expect(buildMonthView('2027-01', demoHistory, undefined)).toBeNull()
})

test('closes every month without warnings or a paycheck in the red', () => {
  for (const { month } of demoHistory.months) {
    const { summary } = viewOf(month)
    expect(summary.myInvoice.isIncomplete).toBe(false)
    expect(summary.myInvoice.totalCents).toBeGreaterThan(0)
    expect(summary.warnings).toEqual([])
    for (const paycheck of summary.paychecks) expect(paycheck.leftoverCents).toBeGreaterThanOrEqual(0)
  }
})

test('carries a partial payment into the open month', () => {
  const carried = viewOf('2026-12').summary.invoices.filter((invoice) => invoice.carriedInCents > 0)
  expect(carried).toHaveLength(1)
  expect(viewOf('2026-11').summary.invoices).toContainEqual(
    expect.objectContaining({ personId: carried[0].personId, status: 'partial', carriedOutCents: carried[0].carriedInCents }),
  )
})

test('has installments that go past the last month', () => {
  const views = demoHistory.registry.people.map((person) => buildPersonView(person.id, demoHistory)!)
  expect(views.some((view) => view.entries.some((entry) => entry.month > '2026-12'))).toBe(true)
})

test('uses ids that the forms accept', () => {
  const { people, sources, banks } = demoHistory.registry
  const paychecks = Object.values(demoMonths).flatMap((month) => month!.paychecks)
  const ids = [
    ...people, ...sources, ...banks, ...demoHistory.entries,
    ...paychecks, ...paychecks.flatMap((paycheck) => paycheck.items),
  ].map((row) => row.id)
  for (const id of ids) expect(z.uuid().safeParse(id).success).toBe(true)
  expect(new Set(ids).size).toBe(ids.length)
})
