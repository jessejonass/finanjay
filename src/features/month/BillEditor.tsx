'use client'

import { useState } from 'react'
import { setBillAmount } from '@/actions/bills'
import { Field, Form, INVALID_MONEY, MoneyInput } from '@/components/form'
import { ModalButton } from '@/components/Modal'
import { useAction } from '@/components/use-action'
import { formatCents, parseMoneyToCents } from '@/domain/money'
import type { MonthKey } from '@/domain/month'

type BillEditorProps = { month: MonthKey; sourceId: string; name: string; amountCents: number | null }

function BillForm({ month, sourceId, amountCents, onDone }: BillEditorProps & { onDone: () => void }) {
  const [amount, setAmount] = useState(amountCents === null ? '' : formatCents(amountCents))
  const { run, isPending, error, setError } = useAction(setBillAmount, onDone)

  function submit() {
    const cents = amount.trim() === '' ? null : parseMoneyToCents(amount)
    if (cents === null && amount.trim() !== '') return setError(INVALID_MONEY)
    run({ month, sourceId, amountCents: cents })
  }

  return (
    <Form onSubmit={submit} onCancel={onDone} isPending={isPending} error={error}>
      <Field label="Valor da fatura" hint="Deixe vazio enquanto não souber o valor.">
        <MoneyInput value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
    </Form>
  )
}

export function BillEditor(props: BillEditorProps) {
  const { name, amountCents } = props
  return (
    <ModalButton
      label={amountCents === null ? 'Informar valor' : formatCents(amountCents)}
      ariaLabel={`Editar fatura de ${name}`}
      title={`Fatura de ${name}`}
      className="min-h-11 font-medium underline decoration-line decoration-2 underline-offset-4 hover:decoration-soft"
    >
      {(close) => <BillForm {...props} onDone={close} />}
    </ModalButton>
  )
}
