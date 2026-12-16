'use client'

import { useState } from 'react'
import { deletePaycheck, savePaycheck } from '@/actions/paychecks'
import { buttonStyles } from '@/components/button'
import { ConfirmButton, Field, Form, INVALID_MONEY, MoneyInput, TextInput } from '@/components/form'
import { ModalButton } from '@/components/Modal'
import { PencilButton } from '@/components/PencilButton'
import { useAction } from '@/components/use-action'
import type { MonthPaycheck } from '@/data/month-view'
import { formatCents, parseMoneyToCents } from '@/domain/money'
import type { MonthKey } from '@/domain/month'

type PaycheckFormProps = { month: MonthKey; paycheck?: MonthPaycheck; onDone: () => void }

function PaycheckForm({ month, paycheck, onDone }: PaycheckFormProps) {
  const [name, setName] = useState(paycheck?.name ?? '')
  const [amount, setAmount] = useState(paycheck ? formatCents(paycheck.amountCents) : '')
  const [repeatsMonthly, setRepeatsMonthly] = useState(paycheck?.repeatsMonthly ?? true)
  const save = useAction(savePaycheck, onDone)
  const removal = useAction(deletePaycheck, onDone)
  const isPending = save.isPending || removal.isPending

  function submit() {
    const amountCents = parseMoneyToCents(amount)
    if (amountCents === null) return save.setError(INVALID_MONEY)
    save.run({ id: paycheck?.id, month, name, amountCents, repeatsMonthly })
  }

  return (
    <Form
      onSubmit={submit}
      onCancel={onDone}
      isPending={isPending}
      error={save.error ?? removal.error}
      danger={
        paycheck && (
          <ConfirmButton
            label="Apagar"
            confirmLabel="Confirmar exclusão"
            disabled={isPending}
            onConfirm={() => removal.run({ id: paycheck.id })}
          />
        )
      }
    >
      <Field label="Nome">
        <TextInput required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Valor recebido">
        <MoneyInput required value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      <label className="flex min-h-11 items-center gap-2.5">
        <input
          type="checkbox"
          checked={repeatsMonthly}
          onChange={(event) => setRepeatsMonthly(event.target.checked)}
          className="size-5 accent-people"
        />
        Repetir todo mês
      </label>
    </Form>
  )
}

export function NewPaycheckButton({ month }: { month: MonthKey }) {
  return (
    <ModalButton
      label="Novo recebimento"
      title="Novo recebimento"
      className={`${buttonStyles.secondary} justify-self-start`}
    >
      {(close) => <PaycheckForm month={month} onDone={close} />}
    </ModalButton>
  )
}

export function PaycheckPencil({ month, paycheck }: { month: MonthKey; paycheck: MonthPaycheck }) {
  return (
    <PencilButton label={`Editar ${paycheck.name}`} title={`Editar ${paycheck.name}`}>
      {(close) => <PaycheckForm month={month} paycheck={paycheck} onDone={close} />}
    </PencilButton>
  )
}
