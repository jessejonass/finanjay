import Link from 'next/link'
import { ColorTag } from '@/components/ColorTag'
import { Section } from '@/components/Section'
import { Subtotals } from '@/components/Subtotals'
import type { MonthEntry, MonthView } from '@/data/month-view'
import { formatCents } from '@/domain/money'
import { addMonths, monthName } from '@/domain/month'
import { subtotalsBy } from '@/domain/subtotals'

export function repetitionLabel(entry: MonthEntry): string | null {
  if (entry.purchaseKind === 'installment') return `${entry.installmentNumber}/${entry.installmentTotal}`
  return entry.purchaseKind === 'recurring' ? 'Todo mês' : null
}

export function PeopleSection({ view }: { view: MonthView }) {
  const { invoices, myInvoice } = view.summary

  return (
    <Section title="Pessoas" tone="people" total={formatCents(myInvoice.peopleCents)}>
      {invoices.length === 0 && <p className="px-1 py-4 text-soft">Ninguém comprou nos seus cartões este mês.</p>}
      {invoices.map((invoice) => {
        const person = view.people.find((item) => item.id === invoice.personId)!
        const entries = view.entries.filter((entry) => entry.personId === person.id)
        return (
          <details key={person.id} className="group border-b border-line">
            <summary className="flex min-h-13 items-center gap-2.5 px-1 [&::-webkit-details-marker]:hidden">
              <span
                aria-hidden
                className="size-2 -rotate-45 border-r-2 border-b-2 border-soft group-open:rotate-45"
              />
              <span className="mr-auto">{person.name}</span>
              <span className="min-w-20 text-right font-medium">{formatCents(invoice.totalCents)}</span>
            </summary>
            <div className="mb-2 rounded-b-[10px] bg-[#e9ecf5] px-3 pt-1">
              <ul className="divide-y divide-[#d5daea] text-sm">
                {invoice.carriedInCents > 0 && (
                  <li className="flex min-h-10 items-center justify-between gap-2 font-medium">
                    Ficou de {monthName(addMonths(view.month, -1))}
                    <span>{formatCents(invoice.carriedInCents)}</span>
                  </li>
                )}
                {entries.map((entry) => {
                  const source = view.sources.find((item) => item.id === entry.sourceId)!
                  return (
                    <li key={entry.id} className="flex min-h-10 flex-wrap items-center gap-x-2.5 gap-y-1 py-1.5">
                      <span>{entry.description}</span>
                      <ColorTag name={source.name} color={source.color} />
                      <span className="text-soft">{repetitionLabel(entry)}</span>
                      <span className="ml-auto">{formatCents(entry.amountCents)}</span>
                    </li>
                  )
                })}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-x-4 border-t border-[#d5daea]">
                <Subtotals
                  label={`Total por cartão de ${person.name}`}
                  subtotals={subtotalsBy(entries, (entry) => entry.sourceId, (entry) => entry.amountCents)}
                  tags={view.sources}
                />
                <Link href={`/months/${view.month}/people/${person.id}`} className="py-2 text-sm font-medium underline">
                  Ver histórico
                </Link>
              </div>
            </div>
          </details>
        )
      })}
    </Section>
  )
}
