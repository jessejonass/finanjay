'use client'

import { useOptimistic } from 'react'
import { setItemPaid } from '@/actions/paychecks'
import { useAction } from '@/components/use-action'
import type { ItemPaidInput } from '@/domain/inputs'

export function PaidCheckbox({ id, description, isPaid }: { id: string; description: string; isPaid: boolean }) {
  const [checked, setChecked] = useOptimistic(isPaid)
  const { run, error } = useAction((input: ItemPaidInput) => {
    setChecked(input.isPaid)
    return setItemPaid(input)
  })

  return (
    <label className="relative inline-grid size-9 place-items-center">
      <input
        type="checkbox"
        aria-label={`${description} pago`}
        checked={checked}
        onChange={(event) => run({ id, isPaid: event.target.checked })}
        className="size-5 accent-bills"
      />
      {error && (
        <span role="alert" className="absolute top-full right-0 z-10 w-max max-w-64 rounded-lg bg-danger-soft px-3 py-2 text-left text-sm">
          {error}
        </span>
      )}
    </label>
  )
}
