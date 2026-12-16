import Link from 'next/link'
import { Disclosure } from '@/components/Disclosure'
import { Section } from '@/components/Section'
import { Subtotals } from '@/components/Subtotals'
import type { MonthView } from '@/data/month-view'
import { formatCents } from '@/domain/money'
import { addMonths, monthName } from '@/domain/month'
import { subtotalsBy } from '@/domain/subtotals'
import { NewEntryButton } from '@/features/entries/EntryButtons'
import { EntryList } from '@/features/entries/EntryList'
import { STATUS_LABELS } from '@/features/entries/invoice-status'
import { InvoiceStatusControl } from '@/features/entries/InvoiceStatusControl'

export function PeopleSection({ view }: { view: MonthView }) {
  const { month, people, sources, isClosed } = view
  const { invoices, myInvoice } = view.summary

  return (
    <Section title="Pessoas" tone="people" total={formatCents(myInvoice.peopleCents)}>
      {invoices.length === 0 && <p className="px-1 py-4 text-soft">Ninguém comprou nos seus cartões este mês.</p>}
      {invoices.map((invoice) => {
        const person = people.find((item) => item.id === invoice.personId)!
        const entries = view.entries.filter((entry) => entry.personId === person.id)
        return (
          <Disclosure
            key={person.id}
            label={person.name}
            aside={
              <>
                {isClosed ? (
                  <span className="text-sm text-soft">{STATUS_LABELS[invoice.status]}</span>
                ) : (
                  <InvoiceStatusControl invoice={invoice} personName={person.name} />
                )}
                <span className="min-w-20 text-right font-medium">{formatCents(invoice.totalCents)}</span>
                {isClosed && invoice.status === 'partial' && (
                  <span className="w-full pb-2.5 pl-5 text-sm text-soft">
                    Pagou {formatCents(invoice.paidCents ?? 0)}, faltam {formatCents(invoice.carriedOutCents)}
                  </span>
                )}
              </>
            }
          >
            <div className="mb-2 rounded-[10px] bg-[#e9ecf5] px-3 pt-1">
              {invoice.carriedInCents > 0 && (
                <p className="flex min-h-10 items-center justify-between gap-2 border-b border-[#d5daea] text-sm font-medium">
                  <span>Ficou de {monthName(addMonths(month, -1))}</span>
                  <span>{formatCents(invoice.carriedInCents)}</span>
                </p>
              )}
              <EntryList entries={entries} month={month} people={people} sources={sources} isReadOnly={isClosed} />
              <div className="flex flex-wrap items-center justify-between gap-x-4 border-t border-[#d5daea]">
                <Subtotals
                  label={`Total por cartão de ${person.name}`}
                  subtotals={subtotalsBy(entries, (entry) => entry.sourceId, (entry) => entry.amountCents)}
                  tags={sources}
                />
                <Link href={`/months/${month}/people/${person.id}`} className="py-2 text-sm font-medium underline">
                  Ver histórico
                </Link>
              </div>
            </div>
          </Disclosure>
        )
      })}
      {!isClosed && (
        <NewEntryButton
          month={month}
          people={people}
          sources={sources}
          className="min-h-11 px-1 font-medium text-people"
        />
      )}
    </Section>
  )
}
