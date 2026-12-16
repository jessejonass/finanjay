import { ColorTag } from '@/components/ColorTag'
import { Section } from '@/components/Section'
import type { MonthView } from '@/data/month-view'
import { formatCents } from '@/domain/money'
import { AddBillButton, BillEditor, BillPencil } from './BillEditor'

export function BillsSection({ view }: { view: MonthView }) {
  const { bills, myInvoice } = view.summary
  const sourcesWithoutBill = view.sources.filter(
    ({ id, kind, isArchived }) => !isArchived && kind !== 'no_bill' && !bills.some((bill) => bill.sourceId === id),
  )

  return (
    <Section title="Faturas e fixos" tone="bills" total={formatCents(myInvoice.billsCents)}>
      <ul>
        {bills.map((bill) => {
          const source = view.sources.find((item) => item.id === bill.sourceId)!
          const editor = { month: view.month, sourceId: source.id, name: source.name, amountCents: bill.amountCents }
          return (
            <li key={bill.sourceId} className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-1">
              <ColorTag name={source.name} color={source.color} />
              {view.isClosed ? (
                <span className="font-medium">
                  {bill.amountCents === null ? 'Sem valor' : formatCents(bill.amountCents)}
                </span>
              ) : (
                <span className="flex items-center gap-3">
                  <BillEditor {...editor} />
                  <BillPencil {...editor} />
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {!view.isClosed && sourcesWithoutBill.length > 0 && (
        <AddBillButton month={view.month} sources={sourcesWithoutBill} />
      )}
    </Section>
  )
}
