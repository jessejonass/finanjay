import { ColorTag } from '@/components/ColorTag'
import { Section } from '@/components/Section'
import { Subtotals } from '@/components/Subtotals'
import type { Bank, MonthPaycheck } from '@/data/month-view'
import { formatCents } from '@/domain/money'
import type { MonthKey } from '@/domain/month'
import { subtotalsBy } from '@/domain/subtotals'
import type { PaycheckSummary } from '@/domain/types'
import { ItemButton } from './ItemButton'
import { PaidCheckbox } from './PaidCheckbox'
import { PaycheckButton } from './PaycheckButton'

type PaycheckSectionProps = {
  month: MonthKey
  paycheck: MonthPaycheck
  summary: PaycheckSummary
  banks: Bank[]
  canAddInvoice: boolean
  isReadOnly: boolean
}

export function PaycheckSection({
  month,
  paycheck,
  summary,
  banks,
  canAddInvoice,
  isReadOnly,
}: PaycheckSectionProps) {
  const { rows, leftoverCents, paidCount } = summary
  const isShort = leftoverCents < 0
  const shared = { month, paycheck, banks, canAddInvoice }

  return (
    <Section
      title={paycheck.name}
      tone="mine"
      note={
        <span className="flex items-baseline gap-3">
          {paidCount} de {rows.length} pagos
          {!isReadOnly && <PaycheckButton month={month} paycheck={paycheck} />}
        </span>
      }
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
                  className={`border-t border-line *:px-1.5 *:py-2.5 *:text-right ${row.kind === 'my_invoice' ? 'bg-mine-soft' : ''}`}
                >
                  <td className="text-left!">
                    {isReadOnly ? row.description : <ItemButton {...shared} item={row} />}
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
                    <span className={`block text-[13px] font-normal md:hidden ${row.remainingCents < 0 ? 'text-mine-ink' : 'text-soft'}`}>
                      {row.remainingCents < 0 ? 'falta' : 'resta'} {formatCents(Math.abs(row.remainingCents))}
                    </span>
                  </td>
                  <td className={`max-md:hidden ${row.remainingCents < 0 ? 'text-mine-ink' : ''}`}>
                    {formatCents(row.remainingCents)}
                  </td>
                  <td>
                    {isReadOnly ? (
                      row.isPaid ? 'Sim' : 'Não'
                    ) : (
                      <PaidCheckbox id={row.id} description={row.description} isPaid={row.isPaid} />
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="flex justify-between border-t-2 border-ink px-1.5 py-3 font-semibold">
          <span>{isShort ? 'Falta' : 'Sobra'}</span>
          <span className={isShort ? 'text-mine-ink' : ''}>{formatCents(Math.abs(leftoverCents))}</span>
        </p>
      </div>
      {rows.length > 0 && (
        <Subtotals
          label={`Total por banco em ${paycheck.name}`}
          subtotals={subtotalsBy(rows, (row) => row.bankId, (row) => row.amountCents)}
          tags={banks}
        />
      )}
      {!isReadOnly && <ItemButton {...shared} />}
    </Section>
  )
}
