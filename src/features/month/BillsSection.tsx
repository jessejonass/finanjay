import { ColorTag } from '@/components/ColorTag'
import { Section } from '@/components/Section'
import type { MonthView } from '@/data/month-view'
import { formatCents } from '@/domain/money'

export function BillsSection({ view }: { view: MonthView }) {
  const { bills, myInvoice } = view.summary

  return (
    <Section title="Faturas e fixos" tone="bills" total={formatCents(myInvoice.billsCents)}>
      <ul>
        {bills.map((bill) => {
          const source = view.sources.find((item) => item.id === bill.sourceId)!
          return (
            <li key={bill.sourceId} className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-1">
              <ColorTag name={source.name} color={source.color} />
              {bill.amountCents === null ? (
                <span className="text-soft">Sem valor</span>
              ) : (
                <span className="font-medium">{formatCents(bill.amountCents)}</span>
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
