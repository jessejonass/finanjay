'use client'

import { useState } from 'react'
import { removeRegistryItem, saveBank, saveBillSource, savePerson } from '@/actions/registry'
import type { ActionResult } from '@/actions/action-result'
import { ConfirmButton, Field, Form, Select, TextInput } from '@/components/form'
import { ModalButton } from '@/components/Modal'
import { useAction } from '@/components/use-action'
import type { SourceKind } from '@/domain/types'
import { SOURCE_KIND_LABELS } from './source-kinds'

export type RegistryType = 'person' | 'bill_source' | 'bank'
export type RegistryItem = { id: string; name: string; color?: string; kind?: SourceKind }

type Values = { name: string; color: string; kind: SourceKind }

const SAVE: Record<RegistryType, (input: Values & { id?: string }) => Promise<ActionResult<unknown>>> = {
  person: ({ id, name }) => savePerson({ id, name }),
  bill_source: saveBillSource,
  bank: ({ id, name, color }) => saveBank({ id, name, color }),
}

type RegistryFormProps = { type: RegistryType; item?: RegistryItem; onDone: () => void }

function useRegistryForm({ type, item, onDone }: RegistryFormProps) {
  const [values, setValues] = useState<Values>({
    name: item?.name ?? '',
    color: item?.color ?? '#353e6e',
    kind: item?.kind ?? 'card',
  })
  const save = useAction(SAVE[type], onDone)
  const removal = useAction(removeRegistryItem, onDone)

  return {
    values,
    set: (changes: Partial<Values>) => setValues((current) => ({ ...current, ...changes })),
    submit: () => save.run({ ...values, id: item?.id }),
    remove: () => item && removal.run({ type, id: item.id }),
    isPending: save.isPending || removal.isPending,
    error: save.error ?? removal.error,
  }
}

function RegistryForm(props: RegistryFormProps) {
  const { type, item, onDone } = props
  const form = useRegistryForm(props)

  return (
    <Form
      onSubmit={form.submit}
      onCancel={onDone}
      isPending={form.isPending}
      error={form.error}
      danger={
        item && (
          <ConfirmButton
            label="Remover"
            confirmLabel="Confirmar remoção"
            disabled={form.isPending}
            onConfirm={form.remove}
          />
        )
      }
    >
      <Field label="Nome">
        <TextInput
          required
          maxLength={60}
          value={form.values.name}
          onChange={(event) => form.set({ name: event.target.value })}
        />
      </Field>
      {type === 'bill_source' && !item && (
        <Field label="Tipo" hint="Não dá para mudar o tipo depois.">
          <Select value={form.values.kind} onChange={(event) => form.set({ kind: event.target.value as SourceKind })}>
            {Object.entries(SOURCE_KIND_LABELS).map(([kind, label]) => (
              <option key={kind} value={kind}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {type !== 'person' && (
        <Field label="Cor">
          <input
            type="color"
            value={form.values.color}
            onChange={(event) => form.set({ color: event.target.value })}
            className="h-11 w-20 rounded-lg border border-line bg-sheet p-1"
          />
        </Field>
      )}
      {item && (
        <p className="text-sm text-soft">
          Remover tira das opções. O que já foi usado continua nos lançamentos antigos.
        </p>
      )}
    </Form>
  )
}

export function AddRegistryButton({ type, label }: { type: RegistryType; label: string }) {
  return (
    <ModalButton label={label} title={label} className="min-h-11 px-1 font-medium text-people-ink">
      {(close) => <RegistryForm type={type} onDone={close} />}
    </ModalButton>
  )
}

export function EditRegistryButton({ type, item }: { type: RegistryType; item: RegistryItem }) {
  return (
    <ModalButton
      label="Editar"
      ariaLabel={`Editar ${item.name}`}
      title={`Editar ${item.name}`}
      className="min-h-11 px-1 underline"
    >
      {(close) => <RegistryForm type={type} item={item} onDone={close} />}
    </ModalButton>
  )
}
