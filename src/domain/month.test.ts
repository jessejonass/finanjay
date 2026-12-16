import { expect, test } from 'vitest'
import { addMonths, formatMonth, isMonthKey, monthName } from './month'

test('adds months across the year boundary', () => {
  expect(addMonths('2026-12', 1)).toBe('2027-01')
  expect(addMonths('2027-01', -1)).toBe('2026-12')
  expect(addMonths('2026-12', 14)).toBe('2028-02')
})

test('accepts only valid month keys', () => {
  expect(isMonthKey('2026-12')).toBe(true)
  expect(isMonthKey('2026-13')).toBe(false)
  expect(isMonthKey('2026-1')).toBe(false)
})

test('formats the month in Portuguese', () => {
  expect(formatMonth('2026-12')).toBe('Dezembro 2026')
  expect(formatMonth('2027-03')).toBe('Março 2027')
})

test('names the month for use inside a sentence', () => {
  expect(monthName('2027-01')).toBe('janeiro')
})
