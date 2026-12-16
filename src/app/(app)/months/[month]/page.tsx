import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getMonthView } from '@/data/month-data'
import { formatMonth, isMonthKey } from '@/domain/month'
import { BillsSection } from '@/features/month/BillsSection'
import { MonthSummaryCard } from '@/features/month/MonthSummaryCard'
import { MonthTabs } from '@/features/month/MonthTabs'
import { MonthWarnings } from '@/features/month/MonthWarnings'
import { OffsetsSection } from '@/features/month/OffsetsSection'
import { PeopleSection } from '@/features/month/PeopleSection'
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

  return (
    <main className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <MonthTabs months={view.months} current={view.month} />
      <MonthSummaryCard view={view} />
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
              paycheck={paycheck}
              summary={view.summary.paychecks[index]}
              banks={view.banks}
            />
          ))}
        </div>
      </div>
    </main>
  )
}
