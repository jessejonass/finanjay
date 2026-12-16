import { ColorTag } from '@/components/ColorTag'
import { Section } from '@/components/Section'
import { Subtotals } from '@/components/Subtotals'
import type { Bank, MonthPaycheck } from '@/data/month-view'
import { formatCents } from '@/domain/money'
import { subtotalsBy } from '@/domain/subtotals'
import type { PaycheckSummary } from '@/domain/types'

type PaycheckSectionProps = { paycheck: MonthPaycheck; summary: PaycheckSummary; banks: Bank[] }

export function PaycheckSection({ paycheck, summary, banks }: PaycheckSectionProps) {
  const { rows, leftoverCents, paidCount } = summary
  const isShort = leftoverCents < 0

  return (
    <Section
      title={paycheck.name}
      tone="mine"
      note={`${paidCount} de ${rows.length} pagos`}
      total={formatCents(paycheck.amountCents)}
    >
      <div className="rounded-b-2xl bg-sheet px-2.5 sm:px-3.5">
        <table className="w-full">
          <thead className="text-sm text-soft max-md:sr-only">
            <tr className="*:px-1.5 *:py-2.5 *:text-right *:font-normal">
              <th scope="col" className="text-left!">Item</th>
              <th scope="col" className="text-left!">Banco</th>
              <th scope="col">Disponível</th>
              <th scope="col">Valor</th>
              <th scope="col">Restante</th>
              <th scope="col">Pago</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const bank = banks.find((item) => item.id === row.bankId)
              return (
                <tr
                  key={row.id}
                  className={`border-t border-line *:px-1.5 *:py-2.5 *:text-right ${row.kind === 'my_invoice' ? 'bg-[#fbeeec]' : ''}`}
                >
                  <td className="text-left!">
                    {row.description}
                    {bank && (
                      <span className="ml-1.5 md:hidden">
                        <ColorTag name={bank.name} color={bank.color} />
                      </span>
                    )}
                    {row.offsetCents > 0 && (
                      <span className="block text-[13px] text-reserve-ink">
                        {formatCents(row.offsetCents)} abate da fatura
                      </span>
                    )}
                  </td>
                  <td className="text-left! max-md:hidden">{bank && <ColorTag name={bank.name} color={bank.color} />}</td>
                  <td className="text-soft max-md:hidden">{formatCents(row.availableCents)}</td>
                  <td className="font-medium whitespace-nowrap">
                    {formatCents(row.amountCents)}
                    <span className={`block text-[13px] font-normal md:hidden ${row.remainingCents < 0 ? 'text-mine' : 'text-soft'}`}>
                      {row.remainingCents < 0 ? 'falta' : 'resta'} {formatCents(Math.abs(row.remainingCents))}
                    </span>
                  </td>
                  <td className={`max-md:hidden ${row.remainingCents < 0 ? 'text-mine' : ''}`}>
                    {formatCents(row.remainingCents)}
                  </td>
                  <td>{row.isPaid ? 'Sim' : 'Não'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="flex justify-between border-t-2 border-ink px-1.5 py-3 font-semibold">
          <span>{isShort ? 'Falta' : 'Sobra'}</span>
          <span className={isShort ? 'text-mine' : ''}>{formatCents(Math.abs(leftoverCents))}</span>
        </p>
      </div>
      {rows.length > 0 && (
        <Subtotals
          label={`Total por banco em ${paycheck.name}`}
          subtotals={subtotalsBy(rows, (row) => row.bankId, (row) => row.amountCents)}
          tags={banks}
        />
      )}
    </Section>
  )
}
