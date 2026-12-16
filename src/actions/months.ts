'use server'

import { loadMonthView } from '@/data/month-view'
import { canCloseMonth } from '@/domain/can-close-month'
import { monthClosedInput, monthInput, type MonthClosedInput, type MonthInputValue } from '@/domain/inputs'
import { userError } from './action-result'
import { runAction } from './run-action'

export async function createFirstMonth(input: MonthInputValue) {
  return runAction(monthInput, input, (db, { month }) => db.rpc('create_first_month', { p_month: month }))
}

/** Receives the month the user saw on the button, so a repeated request cannot create another one. */
export async function createNextMonth(input: MonthInputValue) {
  return runAction(monthInput, input, (db, { month }) => db.rpc('create_next_month', { p_expected: month }))
}

export async function deleteLastMonth(input: MonthInputValue) {
  return runAction(monthInput, input, (db, { month }) => db.rpc('delete_last_month', { p_month: month }))
}

export async function setMonthClosed(input: MonthClosedInput) {
  return runAction(monthClosedInput, input, async (db, { month, isClosed }) => {
    if (isClosed) {
      const view = await loadMonthView(db, month)
      if (view && !canCloseMonth(view.summary.invoices)) {
        return userError('Defina a situação de todas as pessoas antes de fechar o mês.')
      }
    }
    return db.rpc('set_month_closed', { p_month: month, p_closed: isClosed })
  })
}
