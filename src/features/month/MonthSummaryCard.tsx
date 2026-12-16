import type { ReactNode } from 'react'
import type { MonthView } from '@/data/month-view'
import { formatCents } from '@/domain/money'
import { monthName } from '@/domain/month'

const DOTS = { bills: 'bg-bills', people: 'bg-people', reserve: 'bg-reserve', mine: 'bg-mine' } as const

function Term({ tone, label, value }: { tone: keyof typeof DOTS; label: string; value: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-sm text-soft">
        <span aria-hidden className={`size-2.5 rounded-[3px] ${DOTS[tone]}`} />
        {label}
      </dt>
      <dd className="text-lg font-medium">{value}</dd>
    </div>
  )
}

/** The bills drawn to scale: what belongs to each person, what is set aside and what is mine. */
function ShareBar({ view }: { view: MonthView }) {
  const { invoices, myInvoice } = view.summary
  const nameOf = new Map(view.people.map((person) => [person.id, person.name]))

  return (
    <div aria-hidden className="flex h-11 gap-0.5 overflow-hidden rounded-lg">
      {invoices
        .filter((invoice) => invoice.totalCents > 0)
        .map((invoice, index) => (
          <span
            key={invoice.personId}
            title={`${nameOf.get(invoice.personId)} ${formatCents(invoice.totalCents)}`}
            className="min-w-[3px] bg-people"
            style={{ flex: invoice.totalCents, opacity: Math.max(0.4, 1 - index * 0.1) }}
          />
        ))}
      {myInvoice.reservedCents > 0 && <span className="bg-reserve" style={{ flex: myInvoice.reservedCents }} />}
      {myInvoice.totalCents > 0 && <span className="bg-mine" style={{ flex: myInvoice.totalCents }} />}
    </div>
  )
}

export function MonthSummaryCard({ view, action }: { view: MonthView; action?: ReactNode }) {
  const { myInvoice } = view.summary

  return (
    <section aria-labelledby="my-invoice" className="rounded-2xl rounded-tl-none bg-sheet px-5 py-6 sm:px-8 sm:py-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 id="my-invoice" className="font-medium">
            Minha fatura de {monthName(view.month)}
          </h1>
          <p className="mb-5 flex flex-wrap items-center gap-x-4 text-[clamp(32px,9vw,42px)] leading-tight font-semibold tracking-tight text-mine-ink sm:text-[54px]">
            {formatCents(myInvoice.totalCents)}
            {myInvoice.isIncomplete && (
              <span className="rounded-md bg-notice-strong px-2 py-1 text-sm font-medium tracking-normal text-ink">
                Incompleta
              </span>
            )}
          </p>
        </div>
        {action}
      </div>
      <ShareBar view={view} />
      <dl className="mt-3.5 grid grid-cols-2 gap-x-8 gap-y-2 sm:flex sm:flex-wrap">
        <Term tone="bills" label="Faturas e fixos" value={formatCents(myInvoice.billsCents)} />
        <Term tone="people" label="Pessoas" value={formatCents(-myInvoice.peopleCents)} />
        <Term tone="reserve" label="Já separado" value={formatCents(-myInvoice.reservedCents)} />
        {myInvoice.coveredCents > 0 && (
          <Term tone="mine" label="Cobri de outras pessoas" value={`+${formatCents(myInvoice.coveredCents)}`} />
        )}
      </dl>
    </section>
  )
}
