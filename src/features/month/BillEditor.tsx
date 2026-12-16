'use client'

import { useState } from 'react'
import { setBillAmount } from '@/actions/bills'
import { Field, Form, INVALID_MONEY, MoneyInput, Select } from '@/components/form'
import { ModalButton } from '@/components/Modal'
import { PencilButton } from '@/components/PencilButton'
import { useAction } from '@/components/use-action'
import { formatCents, parseMoneyToCents } from '@/domain/money'
import type { MonthKey } from '@/domain/month'
import type { BillSource } from '@/data/month-view'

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
  const label = amountCents === null ? 'Informar valor' : formatCents(amountCents)
  return (
    <ModalButton
      label={label}
      ariaLabel={`Fatura de ${name}: ${label}`}
      title={`Fatura de ${name}`}
      className="min-h-11 font-medium underline decoration-line decoration-2 underline-offset-4 hover:decoration-soft"
    >
      {(close) => <BillForm {...props} onDone={close} />}
    </ModalButton>
  )
}

export function BillPencil(props: BillEditorProps) {
  return (
    <PencilButton label={`Editar fatura de ${props.name}`} title={`Fatura de ${props.name}`}>
      {(close) => <BillForm {...props} onDone={close} />}
    </PencilButton>
  )
}

type AddBillProps = { month: MonthKey; sources: BillSource[] }

function AddBillForm({ month, sources, onDone }: AddBillProps & { onDone: () => void }) {
  const [sourceId, setSourceId] = useState(sources[0].id)
  const [amount, setAmount] = useState('')
  const { run, isPending, error, setError } = useAction(setBillAmount, onDone)

  function submit() {
    const amountCents = parseMoneyToCents(amount)
    if (amountCents === null) return setError(INVALID_MONEY)
    run({ month, sourceId, amountCents })
  }

  return (
    <Form onSubmit={submit} onCancel={onDone} isPending={isPending} error={error}>
      <Field label="Cartão ou valor fixo">
        <Select value={sourceId} onChange={(event) => setSourceId(event.target.value)}>
          {sources.map((source) => (
            <option key={source.id} value={source.id}>
              {source.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Valor da fatura">
        <MoneyInput required value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
    </Form>
  )
}

/** For cards created after this month: they only get a blank bill in the latest one. */
export function AddBillButton({ month, sources }: AddBillProps) {
  return (
    <ModalButton label="Adicionar fatura" title="Adicionar fatura" className="min-h-11 px-1 font-medium text-bills">
      {(close) => <AddBillForm month={month} sources={sources} onDone={close} />}
    </ModalButton>
  )
}
