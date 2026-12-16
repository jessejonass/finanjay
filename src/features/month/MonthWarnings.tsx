import type { MonthView } from '@/data/month-view'
import { formatCents } from '@/domain/money'
import { addMonths, monthName } from '@/domain/month'
import { subtotalsBy } from '@/domain/subtotals'
import type { Warning } from '@/domain/types'

const listFormat = new Intl.ListFormat('pt-BR')

export function MonthWarnings({ view }: { view: MonthView }) {
  const { warnings } = view.summary
  if (warnings.length === 0) return null

  const sourceName = (id: string) => view.sources.find((source) => source.id === id)!.name
  const personName = (id: string) => view.people.find((person) => person.id === id)!.name

  function listPeopleOn(sourceId: string): string {
    const entries = view.entries.filter((entry) => entry.sourceId === sourceId)
    const totals = subtotalsBy(entries, (entry) => entry.personId, (entry) => entry.amountCents)
    return totals.map(({ key, totalCents }) => `${personName(key!)} ${formatCents(totalCents)}`).join(' + ')
  }

  function describe(warning: Exclude<Warning, { type: 'bill_missing' }>): string {
    switch (warning.type) {
      case 'card_exceeded':
        return `A fatura de ${sourceName(warning.sourceId)} está em ${formatCents(warning.billCents)}, mas os lançamentos das pessoas nesse cartão somam ${formatCents(warning.peopleCents)} (${listPeopleOn(warning.sourceId)}). Confira o valor da fatura e os lançamentos.`
      case 'previous_open':
        return `Em ${monthName(addMonths(view.month, -1))}, ainda em aberto: ${listFormat.format(warning.personIds.map(personName))}.`
      case 'my_invoice_unassigned':
        return 'Minha fatura ainda não está em nenhum recebimento.'
    }
  }

  const missing = warnings.filter((warning) => warning.type === 'bill_missing')
  const others = warnings.filter((warning) => warning.type !== 'bill_missing')

  return (
    <section aria-labelledby="month-warnings" className="mt-3.5 rounded-[10px] bg-notice px-4 py-3">
      <h2 id="month-warnings" className="font-medium">
        Para conferir
      </h2>
      <ul className="mt-1 grid gap-1.5">
        {missing.length > 0 && (
          <li>Falta o valor da fatura: {listFormat.format(missing.map((warning) => sourceName(warning.sourceId)))}.</li>
        )}
        {others.map((warning) => {
          const text = describe(warning)
          return <li key={text}>{text}</li>
        })}
      </ul>
    </section>
  )
}
