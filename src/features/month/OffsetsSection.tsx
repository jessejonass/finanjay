import { Section } from '@/components/Section'
import type { MonthView } from '@/data/month-view'
import { formatCents } from '@/domain/money'
import { OffsetButton, OffsetPencil } from './OffsetButton'

export function OffsetsSection({ view }: { view: MonthView }) {
  const fromPaychecks = view.paychecks.flatMap((paycheck) =>
    paycheck.items.filter((item) => item.offsetCents > 0).map((item) => ({ ...item, paycheckName: paycheck.name })),
  )
  // These rows are edited in their paycheck, so they leave the space of the pencil the others have.
  const hasPencils = !view.isClosed && view.standaloneOffsets.length > 0

  return (
    <Section title="Já separado" tone="reserve" total={formatCents(view.summary.myInvoice.reservedCents)}>
      <ul>
        {fromPaychecks.map((item) => (
          <li key={item.id} className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-1">
            <span>
              {item.description} <span className="text-sm text-soft">de {item.paycheckName}</span>
            </span>
            <span className={`font-medium ${hasPencils ? 'mr-11' : ''}`}>{formatCents(item.offsetCents)}</span>
          </li>
        ))}
        {view.standaloneOffsets.map((offset) => (
          <li key={offset.id} className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-1">
            {view.isClosed ? offset.description : <OffsetButton month={view.month} item={offset} />}
            <span className="ml-auto font-medium">{formatCents(offset.amountCents)}</span>
            {!view.isClosed && <OffsetPencil month={view.month} item={offset} />}
          </li>
        ))}
      </ul>
      {!view.isClosed && <OffsetButton month={view.month} />}
    </Section>
  )
}
