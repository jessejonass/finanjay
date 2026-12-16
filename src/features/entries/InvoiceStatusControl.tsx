'use client'

import { useOptimistic, useState } from 'react'
import { setInvoiceStatus } from '@/actions/person-invoices'
import type { ActionResult } from '@/actions/action-result'
import { editableStyles } from '@/components/button'
import { Field, Form, INVALID_MONEY, MoneyInput } from '@/components/form'
import { Modal } from '@/components/Modal'
import { useAction } from '@/components/use-action'
import type { InvoiceStatusInput } from '@/domain/inputs'
import { formatCents, parseMoneyToCents } from '@/domain/money'
import { INVOICE_STATUSES, type InvoiceStatus, type PersonInvoice } from '@/domain/types'
import { STATUS_LABELS } from './invoice-status'

const TONES: Record<InvoiceStatus, string> = {
  open: 'border-line bg-sheet',
  paid: 'border-[#dff1e6] bg-[#dff1e6] text-[#1d5a3f]',
  unpaid: 'border-[#fbe0dc] bg-[#fbe0dc] text-[#8c2b1d]',
  partial: 'border-[#fff0c7] bg-[#fff0c7]',
}

type InvoiceStatusControlProps = { invoice: PersonInvoice; personName: string }

function useInvoiceStatus(invoice: PersonInvoice) {
  const [isAskingAmount, setIsAskingAmount] = useState(false)
  const [status, setStatus] = useOptimistic(invoice.status)

  async function save(input: InvoiceStatusInput): Promise<ActionResult<unknown>> {
    if (input.status !== 'partial') setStatus(input.status)
    return setInvoiceStatus(input)
  }
  const action = useAction(save, () => setIsAskingAmount(false))

  function choose(next: InvoiceStatus) {
    if (next === 'partial') return setIsAskingAmount(true)
    action.run({ personId: invoice.personId, month: invoice.month, status: next })
  }

  function savePartial(amount: string) {
    const paidCents = parseMoneyToCents(amount)
    if (paidCents === null) return action.setError(INVALID_MONEY)
    action.run({ personId: invoice.personId, month: invoice.month, status: 'partial', paidCents })
  }

  function closeAmount() {
    action.setError(null)
    setIsAskingAmount(false)
  }

  return { status, isAskingAmount, choose, savePartial, closeAmount, isPending: action.isPending, error: action.error }
}

export function InvoiceStatusControl({ invoice, personName }: InvoiceStatusControlProps) {
  const control = useInvoiceStatus(invoice)

  return (
    <>
      <select
        aria-label={`Situação de ${personName}`}
        value={control.status}
        onChange={(event) => control.choose(event.target.value as InvoiceStatus)}
        className={`min-h-9 rounded-lg border px-2 text-sm ${TONES[control.status]}`}
      >
        {INVOICE_STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_LABELS[status]}
          </option>
        ))}
      </select>
      {invoice.status === 'partial' && (
        <button
          type="button"
          onClick={() => control.choose('partial')}
          className={`order-last w-full pb-2.5 pl-5 text-sm text-soft ${editableStyles}`}
        >
          Pagou {formatCents(invoice.paidCents ?? 0)}, faltam {formatCents(invoice.carriedOutCents)}
        </button>
      )}
      {invoice.status === 'open' && invoice.paidCents !== null && (
        <span className="order-last w-full pb-2.5 pl-5 text-sm text-mine">
          Pagou {formatCents(invoice.paidCents)} antes de a fatura mudar. Escolha a situação de novo.
        </span>
      )}
      {control.error && !control.isAskingAmount && (
        <span role="alert" className="text-sm text-mine">
          {control.error}
        </span>
      )}
      {control.isAskingAmount && (
        <Modal title={`Pagamento parcial de ${personName}`} onClose={control.closeAmount}>
          <PartialForm
            invoice={invoice}
            onSubmit={control.savePartial}
            onCancel={control.closeAmount}
            isPending={control.isPending}
            error={control.error}
          />
        </Modal>
      )}
    </>
  )
}

type PartialFormProps = {
  invoice: PersonInvoice
  onSubmit: (amount: string) => void
  onCancel: () => void
  isPending: boolean
  error: string | null
}

function PartialForm({ invoice, onSubmit, ...form }: PartialFormProps) {
  const [amount, setAmount] = useState(invoice.paidCents ? formatCents(invoice.paidCents) : '')
  return (
    <Form onSubmit={() => onSubmit(amount)} {...form}>
      <Field
        label="Quanto foi pago"
        hint={`A fatura é ${formatCents(invoice.totalCents)}. O restante passa para o mês seguinte.`}
      >
        <MoneyInput required value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
    </Form>
  )
}
