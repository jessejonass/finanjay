import { describe, expect, test } from 'vitest'
import { formatCents, parseMoneyToCents } from './money'

describe('parseMoneyToCents', () => {
  test.each([
    ['1.234,56', 123456],
    ['1234,56', 123456],
    ['1234.56', 123456],
    ['1.234', 123400],
    ['1.234.567,89', 123456789],
    ['R$ 12,5', 1250],
    ['0', 0],
  ])('reads %s', (input, cents) => {
    expect(parseMoneyToCents(input)).toBe(cents)
  })

  test.each(['', 'abc', '1,2,3', '12,345', '1.44.9', '-5'])('rejects %j', (input) => {
    expect(parseMoneyToCents(input)).toBeNull()
  })
})

describe('formatCents', () => {
  test.each([
    [123456, '1.234,56'],
    [-8994, '-89,94'],
    [5, '0,05'],
    [0, '0,00'],
    [-0, '0,00'],
  ])('formats %d', (cents, text) => {
    expect(formatCents(cents)).toBe(text)
  })
})
