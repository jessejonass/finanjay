const DECIMAL_COMMA = /^(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/
const DECIMAL_DOT = /^(\d+)\.(\d{1,2})$/

/** Reads typed BRL values as text, since float math would lose cents. */
export function parseMoneyToCents(input: string): number | null {
  const text = input.replace(/R\$|\s/g, '')
  const match = DECIMAL_COMMA.exec(text) ?? DECIMAL_DOT.exec(text)
  if (!match) return null

  const [, whole, decimals = ''] = match
  const cents = Number(whole.replaceAll('.', '') + decimals.padEnd(2, '0'))
  return Number.isSafeInteger(cents) ? cents : null
}

const formatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatCents(cents: number): string {
  return formatter.format(cents / 100)
}
