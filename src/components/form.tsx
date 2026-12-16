'use client'

import { useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { buttonStyles, inputStyles } from './button'

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      {label}
      {children}
      {hint && <span className="text-sm text-soft">{hint}</span>}
    </label>
  )
}

export function TextInput(props: ComponentProps<'input'>) {
  return <input type="text" autoComplete="off" className={inputStyles} {...props} />
}

export function MoneyInput(props: Omit<ComponentProps<'input'>, 'type' | 'inputMode'>) {
  return <TextInput inputMode="decimal" placeholder="0,00" {...props} />
}

export function Select(props: ComponentProps<'select'>) {
  return <select className={inputStyles} {...props} />
}

export const INVALID_MONEY = 'Digite um valor como 1.234,56.'

type ConfirmButtonProps = { label: string; confirmLabel: string; disabled: boolean; onConfirm: () => void }

export function ConfirmButton({ label, confirmLabel, disabled, onConfirm }: ConfirmButtonProps) {
  const [isConfirming, setIsConfirming] = useState(false)
  return (
    <button
      type="button"
      disabled={disabled}
      className={buttonStyles.danger}
      onClick={() => (isConfirming ? onConfirm() : setIsConfirming(true))}
    >
      {isConfirming ? confirmLabel : label}
    </button>
  )
}

type FormProps = {
  onSubmit: () => void
  onCancel: () => void
  isPending: boolean
  error: string | null
  danger?: ReactNode
  children: ReactNode
}

export function Form({ onSubmit, onCancel, isPending, error, danger, children }: FormProps) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      {children}
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3">
          {error}
        </p>
      )}
      <div className="mt-1 flex flex-wrap justify-end gap-2">
        {danger && <div className="mr-auto">{danger}</div>}
        <button type="button" className={buttonStyles.secondary} onClick={onCancel}>
          Cancelar
        </button>
        <button disabled={isPending} className={buttonStyles.primary}>
          {isPending ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}
