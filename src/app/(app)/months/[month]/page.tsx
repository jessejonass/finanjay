import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getMonthView } from '@/data/month-data'
import { addMonths, formatMonth, isMonthKey } from '@/domain/month'
import { BillsSection } from '@/features/month/BillsSection'
import { CloseMonthButton, DeleteMonthButton, NextMonthButton } from '@/features/month/MonthActions'
import { MonthSummaryCard } from '@/features/month/MonthSummaryCard'
import { MonthTabs } from '@/features/month/MonthTabs'
import { MonthWarnings } from '@/features/month/MonthWarnings'
import { OffsetsSection } from '@/features/month/OffsetsSection'
import { PeopleSection } from '@/features/month/PeopleSection'
import { NewEntryButton } from '@/features/entries/EntryButtons'
import { NewPaycheckButton } from '@/features/paychecks/PaycheckButton'
import { PaycheckSection } from '@/features/paychecks/PaycheckSection'

type MonthPageProps = PageProps<'/months/[month]'>

export async function generateMetadata({ params }: MonthPageProps): Promise<Metadata> {
  const { month } = await params
  return { title: isMonthKey(month) ? formatMonth(month) : 'Mês não encontrado' }
}

export default async function MonthPage({ params }: MonthPageProps) {
  const { month } = await params
  const view = isMonthKey(month) ? await getMonthView(month) : null
  if (!view) notFound()

  const isLatest = view.months.at(-1)!.month === view.month
  const canAddInvoice = view.summary.warnings.some((warning) => warning.type === 'my_invoice_unassigned')

  return (
    <main className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <MonthTabs
        months={view.months}
        current={view.month}
        action={<NextMonthButton month={addMonths(view.months.at(-1)!.month, 1)} />}
      />
      <MonthSummaryCard view={view} action={
          <div className="grid justify-items-end gap-1">
            <CloseMonthButton month={view.month} isClosed={view.isClosed} />
            {isLatest && !view.isClosed && <DeleteMonthButton month={view.month} previous={view.months.at(-2)?.month} />}
          </div>
        } />
      <MonthWarnings view={view} />
      <div className="mt-8 grid items-start gap-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="grid gap-7">
          <PeopleSection view={view} />
          <BillsSection view={view} />
          <OffsetsSection view={view} />
        </div>
        <div className="grid gap-7">
          {view.paychecks.map((paycheck, index) => (
            <PaycheckSection
              key={paycheck.id}
              month={view.month}
              paycheck={paycheck}
              summary={view.summary.paychecks[index]}
              banks={view.banks}
              canAddInvoice={canAddInvoice}
              isReadOnly={view.isClosed}
            />
          ))}
          {!view.isClosed && <NewPaycheckButton month={view.month} />}
        </div>
      </div>
      {!view.isClosed && (
        <NewEntryButton
          month={view.month}
          people={view.people}
          sources={view.sources}
          className="fixed right-4 bottom-4 min-h-12 rounded-xl bg-people px-5 font-medium text-white shadow-lg shadow-black/30 lg:hidden"
        />
      )}
    </main>
  )
}
