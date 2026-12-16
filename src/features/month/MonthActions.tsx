'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { createFirstMonth, createNextMonth, setMonthClosed } from '@/actions/months'
import { buttonStyles } from '@/components/button'
import { Field, TextInput } from '@/components/form'
import { useAction } from '@/components/use-action'
import { monthName, type MonthKey } from '@/domain/month'

function ActionError({ message }: { message: string | null }) {
  return (
    message && (
      <p role="alert" className="text-sm text-mine">
        {message}
      </p>
    )
  )
}

export function NextMonthButton({ month }: { month: MonthKey }) {
  const router = useRouter()
  const { run, isPending, error } = useAction(createNextMonth, () => router.push(`/months/${month}`))

  return (
    <div className="flex flex-none items-center gap-3">
      <button
        type="button"
        disabled={isPending}
        onClick={() => run({ month })}
        className="min-h-11 px-2 font-medium text-people disabled:opacity-60"
      >
        {isPending ? 'Criando...' : `Criar ${monthName(month)}`}
      </button>
      <ActionError message={error} />
    </div>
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
