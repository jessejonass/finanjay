import type { ReactNode } from 'react'
import type { MonthView } from '@/data/month-view'
import { formatCents } from '@/domain/money'
import { monthName } from '@/domain/month'

const DOTS = { people: 'bg-people', reserve: 'bg-reserve', mine: 'bg-mine' } as const
const SLICE_INK = {
  people: 'text-white',
  reserve: 'text-[#14182b]',
  mine: 'text-[light-dark(#fff,#14182b)]',
} as const

function Share({ tone, label, cents }: { tone: keyof typeof DOTS; label: string; cents: number }) {
  return (
    <li>
      <span className="flex items-center gap-1.5 text-sm text-soft">
        <span aria-hidden className={`size-2.5 rounded-[3px] ${DOTS[tone]}`} />
        {label}
      </span>
      <span className="text-lg font-medium">{formatCents(cents)}</span>
    </li>
  )
}

function Slice({ tone, name, cents }: { tone: keyof typeof DOTS; name: string; cents: number }) {
  if (cents <= 0) return null
  return (
    <span
      title={`${name}: ${formatCents(cents)}`}
      className={`@container flex min-w-[3px] items-center ${DOTS[tone]}`}
      style={{ flex: cents }}
    >
      <span className={`hidden w-full truncate px-2.5 text-sm font-medium @min-[4rem]:block ${SLICE_INK[tone]}`}>
        {name}
      </span>
    </span>
  )
}

/** The bills drawn to scale: what belongs to each person, what is set aside and what is mine. */
function ShareBar({ view }: { view: MonthView }) {
  const { invoices, myInvoice } = view.summary
  const nameOf = new Map(view.people.map((person) => [person.id, person.name]))

  return (
    <div aria-hidden className="flex h-11 gap-0.5 overflow-hidden rounded-lg">
      {invoices.map((invoice) => (
        <Slice key={invoice.personId} tone="people" name={nameOf.get(invoice.personId)!} cents={invoice.totalCents} />
      ))}
      <Slice tone="reserve" name="Já separado" cents={myInvoice.reservedCents} />
      <Slice tone="mine" name="Minha fatura" cents={myInvoice.totalCents} />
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
      {/* What the whole bar adds up to, so it has no color of its own. */}
      <dl className="mb-2 flex flex-wrap gap-x-6">
        <div className="flex items-baseline gap-2">
          <dt className="text-sm text-soft">Faturas e fixos</dt>
          <dd className="text-lg font-medium">{formatCents(myInvoice.billsCents)}</dd>
        </div>
        {myInvoice.coveredCents > 0 && (
          <div className="flex items-baseline gap-2">
            <dt className="text-sm text-soft">Cobri de outras pessoas</dt>
            <dd className="text-lg font-medium">+{formatCents(myInvoice.coveredCents)}</dd>
          </div>
        )}
      </dl>
      <ShareBar view={view} />
      <ul aria-label="Como a fatura se divide" className="mt-3.5 grid grid-cols-2 gap-x-8 gap-y-2 sm:flex sm:flex-wrap">
        <Share tone="people" label="Pessoas" cents={myInvoice.peopleCents} />
        <Share tone="reserve" label="Já separado" cents={myInvoice.reservedCents} />
        <Share tone="mine" label="Minha fatura" cents={myInvoice.totalCents} />
      </ul>
    </section>
  )
}
