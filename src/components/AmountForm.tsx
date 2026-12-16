'use client'

import { useState } from 'react'
import type { ActionResult } from '@/actions/action-result'
import { formatCents, parseMoneyToCents } from '@/domain/money'
import { ConfirmButton, Field, Form, INVALID_MONEY, MoneyInput, TextInput } from './form'
import { useAction } from './use-action'

export type AmountItem = { id: string; description: string; amountCents: number }

type AmountFormProps = {
  item?: AmountItem
  onSave: (input: { id?: string; description: string; amountCents: number }) => Promise<ActionResult<unknown>>
  onRemove: (input: { id: string }) => Promise<ActionResult<unknown>>
  onDone: () => void
}

/** Description plus value, shared by notes and standalone reserved amounts. */
export function AmountForm({ item, onSave, onRemove, onDone }: AmountFormProps) {
  const [description, setDescription] = useState(item?.description ?? '')
  const [amount, setAmount] = useState(item ? formatCents(item.amountCents) : '')
  const save = useAction(onSave, onDone)
  const removal = useAction(onRemove, onDone)
  const isPending = save.isPending || removal.isPending

  function submit() {
    const amountCents = parseMoneyToCents(amount)
    if (amountCents === null) return save.setError(INVALID_MONEY)
    save.run({ id: item?.id, description, amountCents })
  }

  return (
    <Form
      onSubmit={submit}
      onCancel={onDone}
      isPending={isPending}
      error={save.error ?? removal.error}
      danger={
        item && (
          <ConfirmButton
            label="Apagar"
            confirmLabel="Confirmar exclusão"
            disabled={isPending}
            onConfirm={() => removal.run({ id: item.id })}
          />
        )
      }
    >
      <Field label="Descrição">
        <TextInput
          required
          maxLength={120}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>
      <Field label="Valor">
        <MoneyInput required value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
    </Form>
  )
}
