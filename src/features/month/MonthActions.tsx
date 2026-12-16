'use client'

import { useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { createFirstMonth, createNextMonth, deleteLastMonth, setMonthClosed } from '@/actions/months'
import { buttonStyles } from '@/components/button'
import { Field, TextInput } from '@/components/form'
import { ModalButton } from '@/components/Modal'
import { useAction } from '@/components/use-action'
import { addMonths, monthName, type MonthKey } from '@/domain/month'

function ActionError({ message }: { message: string | null }) {
  return (
    message && (
      <p role="alert" className="text-sm text-mine-ink">
        {message}
      </p>
    )
  )
}

type ConfirmMonthProps = {
  label: string
  isDanger?: boolean
  children: ReactNode
  onConfirm: () => void
  onCancel: () => void
  isPending: boolean
  error: string | null
}

function ConfirmMonth({ label, isDanger, children, onConfirm, onCancel, isPending, error }: ConfirmMonthProps) {
  return (
    <div className="grid gap-4">
      <p>{children}</p>
      <ActionError message={error} />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={buttonStyles.secondary} onClick={onCancel}>
          Cancelar
        </button>
        <button
          type="button"
          disabled={isPending}
          className={isDanger ? buttonStyles.danger : buttonStyles.primary}
          onClick={onConfirm}
        >
          {label}
        </button>
      </div>
    </div>
  )
}

function CreateMonth({ month, onCancel }: { month: MonthKey; onCancel: () => void }) {
  const router = useRouter()
  const { run, isPending, error } = useAction(createNextMonth, () => router.push(`/months/${month}`))

  return (
    <ConfirmMonth
      label={`Criar ${monthName(month)}`}
      onConfirm={() => run({ month })}
      onCancel={onCancel}
      isPending={isPending}
      error={error}
    >
      Copia de {monthName(addMonths(month, -1))} os valores fixos e os recebimentos que se repetem. Mudanças feitas
      depois em {monthName(addMonths(month, -1))} não chegam a {monthName(month)}.
    </ConfirmMonth>
  )
}

export function NextMonthButton({ month }: { month: MonthKey }) {
  const label = `Criar ${monthName(month)}`
  return (
    <ModalButton
      key={month}
      label={label}
      title={`${label}?`}
      className="min-h-11 flex-none px-2 font-medium text-people-ink"
    >
      {(close) => <CreateMonth month={month} onCancel={close} />}
    </ModalButton>
  )
}

function DeleteMonth({ month, previous, onCancel }: { month: MonthKey; previous?: MonthKey; onCancel: () => void }) {
  const router = useRouter()
  const { run, isPending, error } = useAction(deleteLastMonth, () =>
    router.push(previous ? `/months/${previous}` : '/'),
  )

  return (
    <ConfirmMonth
      label={`Apagar ${monthName(month)}`}
      isDanger
      onConfirm={() => run({ month })}
      onCancel={onCancel}
      isPending={isPending}
      error={error}
    >
      Apaga faturas, recebimentos, situações e compras lançadas em {monthName(month)}. Parcelas continuam guardadas e
      voltam se você criar o mês de novo. Não dá para desfazer.
    </ConfirmMonth>
  )
}

export function DeleteMonthButton({ month, previous }: { month: MonthKey; previous?: MonthKey }) {
  return (
    <ModalButton label="Apagar mês" title={`Apagar ${monthName(month)}?`} className="min-h-9 text-sm text-soft underline">
      {(close) => <DeleteMonth month={month} previous={previous} onCancel={close} />}
    </ModalButton>
  )
}

export function CloseMonthButton({ month, isClosed }: { month: MonthKey; isClosed: boolean }) {
  const { run, isPending, error } = useAction(setMonthClosed)

  return (
    <div className="grid max-w-60 justify-items-end gap-2 text-right">
      <button
        type="button"
        disabled={isPending}
        onClick={() => run({ month, isClosed: !isClosed })}
        className={`${buttonStyles.secondary} whitespace-nowrap`}
      >
        {isClosed ? 'Reabrir mês' : 'Fechar mês'}
      </button>
      <ActionError message={error} />
    </div>
  )
}

export function FirstMonthForm({ suggestedMonth }: { suggestedMonth: MonthKey }) {
  const router = useRouter()
  const [month, setMonth] = useState(suggestedMonth)
  const { run, isPending, error } = useAction(createFirstMonth, () => router.push(`/months/${month}`))

  return (
    <form
      className="mt-6 grid gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        run({ month })
      }}
    >
      <Field label="Mês">
        <TextInput type="month" required value={month} onChange={(event) => setMonth(event.target.value)} />
      </Field>
      <ActionError message={error} />
      <button disabled={isPending} className={buttonStyles.primary}>
        Criar mês
      </button>
    </form>
  )
}
