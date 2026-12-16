import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { Section } from '@/components/Section'
import { getPersonView } from '@/data/registry-data'
import { invoiceOf } from '@/data/person-view'
import { formatCents } from '@/domain/money'
import { addMonths, formatMonth, isMonthKey, monthName } from '@/domain/month'
import { subtotalsBy } from '@/domain/subtotals'
import { NewEntryButton } from '@/features/entries/EntryButtons'
import { EntryList } from '@/features/entries/EntryList'
import { STATUS_LABELS } from '@/features/entries/invoice-status'

export const metadata: Metadata = { title: 'Fatura da pessoa' }

export default async function PersonPage({ params }: PageProps<'/months/[month]/people/[personId]'>) {
  const { month, personId } = await params
  const isValid = isMonthKey(month) && z.uuid().safeParse(personId).success
  const view = isValid ? await getPersonView(personId) : null
  const status = view?.months.find((item) => item.month === month)
  if (!view || !status) notFound()

  const { person, people, sources } = view
  const invoice = invoiceOf(view, month)
  const entries = view.entries.filter((entry) => entry.month === month)
  const upcoming = view.entries
    .filter((entry) => entry.month > month && entry.purchaseKind === 'installment')
    .sort((a, b) => a.month.localeCompare(b.month))
  const upcomingMonths = [...new Set(upcoming.map((entry) => entry.month))]

  return (
    <main className="mx-auto max-w-3xl px-4 pt-6 pb-24 sm:px-6">
      <Link href={`/months/${month}`} className="inline-block py-2 underline">
        Voltar para {monthName(month)}
      </Link>
      <div className="mt-2 mb-8 flex flex-wrap items-baseline justify-between gap-x-6">
        <h1 className="text-3xl font-semibold">{person.name}</h1>
        <p className="text-3xl font-semibold text-people-ink">{formatCents(invoice?.totalCents ?? 0)}</p>
      </div>

      <div className="grid gap-8">
        <Section title={`Fatura de ${monthName(month)}`} tone="people" note={invoice && STATUS_LABELS[invoice.status]}>
          {invoice !== null && invoice.carriedInCents > 0 && (
            <p className="flex min-h-11 items-center justify-between border-b border-line px-1 font-medium">
              <span>Ficou de {monthName(addMonths(month, -1))}</span>
              <span>{formatCents(invoice.carriedInCents)}</span>
            </p>
          )}
          {entries.length === 0 && <p className="px-1 py-4 text-soft">Nenhum lançamento neste mês.</p>}
          {subtotalsBy(entries, (entry) => entry.sourceId, (entry) => entry.amountCents).map(({ key, totalCents }) => (
            <div key={key} className="mt-4 rounded-[10px] bg-well px-3 py-2">
              <h3 className="flex justify-between py-1 font-medium">
                <span>{sources.find((source) => source.id === key)!.name}</span>
                <span>{formatCents(totalCents)}</span>
              </h3>
              <EntryList
                entries={entries.filter((entry) => entry.sourceId === key)}
                month={month}
                people={people}
                sources={sources}
                isReadOnly={status.isClosed}
              />
            </div>
          ))}
          {!status.isClosed && !person.isArchived && (
            <NewEntryButton
              month={month}
              people={people}
              sources={sources}
              personId={person.id}
              className="min-h-11 px-1 font-medium text-people-ink"
            />
          )}
        </Section>

        <Section title="Próximas parcelas" tone="people" total={formatCents(upcoming.reduce((sum, entry) => sum + entry.amountCents, 0))}>
          {upcoming.length === 0 && <p className="px-1 py-4 text-soft">Nenhuma parcela depois deste mês.</p>}
          {upcomingMonths.map((upcomingMonth) => (
            <div key={upcomingMonth} className="border-b border-line px-1 py-2.5">
              <h3 className="font-medium">{formatMonth(upcomingMonth)}</h3>
              <EntryList
                entries={upcoming.filter((entry) => entry.month === upcomingMonth)}
                month={upcomingMonth}
                people={people}
                sources={sources}
                isReadOnly
              />
            </div>
          ))}
        </Section>

        <Section title="Histórico" tone="people">
          <table className="w-full">
            <thead className="text-sm text-soft">
              <tr className="*:px-1 *:py-2.5 *:font-normal">
                <th scope="col" className="text-left">Mês</th>
                <th scope="col" className="text-left">Situação</th>
                <th scope="col" className="text-right">Fatura</th>
                <th scope="col" className="text-right">Ficou devendo</th>
              </tr>
            </thead>
            <tbody>
              {view.invoices.toReversed().map((item) => (
                <tr key={item.month} className="border-t border-line *:px-1 *:py-3">
                  <td>{formatMonth(item.month)}</td>
                  <td>{STATUS_LABELS[item.status]}</td>
                  <td className="text-right">{formatCents(item.totalCents)}</td>
                  <td className="text-right">{formatCents(item.carriedOutCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </div>
    </main>
  )
}
