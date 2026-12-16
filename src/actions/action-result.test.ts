import { expect, test } from 'vitest'
import { toActionError, userError } from './action-result'

test('explains known database errors in plain words', () => {
  expect(toActionError({ message: 'month_closed', code: 'P0001' })).toBe('Este mês está fechado. Reabra para editar.')
  expect(toActionError({ message: 'duplicate key "people_active_name"', code: '23505' })).toBe(
    'Já existe um item com esse nome.',
  )
  expect(
    toActionError({ message: 'duplicate key value violates unique constraint "paycheck_items_single_invoice"', code: '23505' }),
  ).toBe('Minha fatura já está em um recebimento deste mês.')
})

test('names the closed month that blocks an installment', () => {
  expect(toActionError({ message: 'installment_month_closed', details: '2027-01' })).toBe(
    'Uma das parcelas cai em Janeiro 2027, que está fechado. Reabra esse mês para lançar.',
  )
})

test('never leaks an unknown database message', () => {
  expect(toActionError({ message: 'relation "x" does not exist' })).toBe('Não foi possível salvar. Tente de novo.')
})

test('passes through messages written for the user', () => {
  expect(toActionError(userError('Valor inválido.').error)).toBe('Valor inválido.')
})
