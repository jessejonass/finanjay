import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getMonths } from '@/data/month-data'
import { FirstMonthForm } from '@/features/month/MonthActions'

export const metadata: Metadata = { title: 'Primeiro mês' }

export default async function HomePage() {
  const months = await getMonths()
  const latest = months.at(-1)
  if (latest) redirect(`/months/${latest.month}`)

  const currentMonth = new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric',
    month: '2-digit',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date())

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-semibold">Comece pelo primeiro mês</h1>
      <FirstMonthForm suggestedMonth={currentMonth} />
    </main>
  )
}
