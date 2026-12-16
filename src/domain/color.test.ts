import { expect, test } from 'vitest'
import { textColorOn } from './color'

test('picks readable text for light and dark tags', () => {
  expect(textColorOn('#d4edbc')).toBe('#1e2545')
  expect(textColorOn('#ffc8aa')).toBe('#1e2545')
  expect(textColorOn('#b10202')).toBe('#ffffff')
  expect(textColorOn('#3d3d3d')).toBe('#ffffff')
})
