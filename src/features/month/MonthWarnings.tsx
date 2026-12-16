import type { MonthView } from '@/data/month-view'
import { formatCents } from '@/domain/money'
import { addMonths, monthName } from '@/domain/month'
import type { Warning } from '@/domain/types'

const listFormat = new Intl.ListFormat('pt-BR')

export function MonthWarnings({ view }: { view: MonthView }) {
  const { warnings } = view.summary
  if (warnings.length === 0) return null

  const sourceName = (id: string) => view.sources.find((source) => source.id === id)!.name
  const personName = (id: string) => view.people.find((person) => person.id === id)!.name

  function describe(warning: Exclude<Warning, { type: 'bill_missing' }>): string {
    switch (warning.type) {
      case 'card_exceeded':
        return `A fatura de ${sourceName(warning.sourceId)} é ${formatCents(warning.billCents)}, mas ${formatCents(warning.peopleCents)} são de outras pessoas.`
      case 'previous_open':
        return `Em ${monthName(addMonths(view.month, -1))}, ainda em aberto: ${listFormat.format(warning.personIds.map(personName))}.`
      case 'my_invoice_unassigned':
        return 'Minha fatura ainda não está em nenhum recebimento.'
    }
  }

  const missing = warnings.filter((warning) => warning.type === 'bill_missing')
  const others = warnings.filter((warning) => warning.type !== 'bill_missing')

  return (
    <ul className="mt-3.5 grid gap-1.5 rounded-[10px] bg-[#fff4d6] px-4 py-3">
      {missing.length > 0 && (
        <li>Falta o valor da fatura: {listFormat.format(missing.map((warning) => sourceName(warning.sourceId)))}.</li>
      )}
      {others.map((warning) => {
        const text = describe(warning)
        return <li key={text}>{text}</li>
      })}
    </ul>
  )
}
