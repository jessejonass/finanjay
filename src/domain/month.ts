export type MonthKey = string

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
] as const

export function isMonthKey(value: string): value is MonthKey {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

export function addMonths(month: MonthKey, count: number): MonthKey {
  const [year, number] = month.split('-').map(Number)
  const index = year * 12 + (number - 1) + count
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
}

export function formatMonth(month: MonthKey): string {
  const [year, number] = month.split('-')
  return `${MONTH_NAMES[Number(number) - 1]} ${year}`
}

/** "dezembro", for use inside a sentence. */
export function monthName(month: MonthKey): string {
  return MONTH_NAMES[Number(month.slice(5)) - 1].toLowerCase()
}
