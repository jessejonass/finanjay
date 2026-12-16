import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getMonths } from '@/data/month-data'

export const metadata: Metadata = { title: 'Primeiro mês' }

export default async function HomePage() {
  const months = await getMonths()
  const latest = months.at(-1)
  if (latest) redirect(`/months/${latest.month}`)

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-semibold">Comece pelo primeiro mês</h1>
    </main>
  )
}
