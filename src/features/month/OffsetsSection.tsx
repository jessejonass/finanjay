import { Section } from '@/components/Section'
import type { MonthView } from '@/data/month-view'
import { formatCents } from '@/domain/money'
import { OffsetButton } from './OffsetButton'

export function OffsetsSection({ view }: { view: MonthView }) {
  const fromPaychecks = view.paychecks.flatMap((paycheck) =>
    paycheck.items.filter((item) => item.offsetCents > 0).map((item) => ({ ...item, paycheckName: paycheck.name })),
  )

  return (
    <Section title="Já separado" tone="reserve" total={formatCents(view.summary.myInvoice.reservedCents)}>
      <ul>
        {fromPaychecks.map((item) => (
          <li key={item.id} className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-1">
            <span>
              {item.description} <span className="text-sm text-soft">de {item.paycheckName}</span>
            </span>
            <span className="font-medium">{formatCents(item.offsetCents)}</span>
          </li>
        ))}
        {view.standaloneOffsets.map((offset) => (
          <li key={offset.id} className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-1">
            {view.isClosed ? offset.description : <OffsetButton month={view.month} item={offset} />}
            <span className="font-medium">{formatCents(offset.amountCents)}</span>
          </li>
        ))}
      </ul>
      {!view.isClosed && <OffsetButton month={view.month} />}
    </Section>
  )
}
