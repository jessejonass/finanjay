'use client'

import Link from 'next/link'
import { ConfirmButton, Field, Form, MoneyInput, Select, TextInput } from '@/components/form'
import type { EntryScope, PurchaseKind } from '@/data/database.types'
import { useEntryForm, type EntryFormOptions } from './use-entry-form'

const KINDS: [PurchaseKind, string][] = [
  ['single', 'Só este mês'],
  ['installment', 'Parcelado'],
  ['recurring', 'Todo mês'],
]
const SCOPES: [EntryScope, string][] = [
  ['this', 'Só este mês'],
  ['this_and_next', 'Este e os próximos'],
]

type ChoiceProps<T extends string> = {
  legend: string
  name: string
  options: [T, string][]
  value: T
  onChange: (value: T) => void
}

function Choice<T extends string>({ legend, name, options, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend className="mb-1.5">{legend}</legend>
      <div className="flex flex-wrap gap-x-5">
        {options.map(([option, label]) => (
          <label key={option} className="flex min-h-11 items-center gap-2">
            <input
              type="radio"
              name={name}
              className="size-4.5 accent-people"
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function EntryForm(options: EntryFormOptions) {
  const form = useEntryForm(options)
  const { values, set } = form
  const { entry, onDone } = options

  if (form.activePeople.length === 0 || form.availableSources.length === 0) {
    return (
      <p>
        Cadastre pelo menos uma pessoa e um cartão em{' '}
        <Link href="/settings" className="font-medium underline">
          Cadastros
        </Link>
        .
      </p>
    )
  }

  return (
    <Form
      onSubmit={form.submit}
      onCancel={onDone}
      isPending={form.isPending}
      error={form.error}
      danger={
        entry && (
          <ConfirmButton
            label="Apagar"
            confirmLabel="Confirmar exclusão"
            disabled={form.isPending}
            onConfirm={form.remove}
          />
        )
      }
    >
      {!entry && (
        <Field label="Pessoa">
          <Select value={values.personId} onChange={(event) => set({ personId: event.target.value })}>
            {form.activePeople.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field label="Descrição">
        <TextInput
          required
          maxLength={120}
          value={values.description}
          onChange={(event) => set({ description: event.target.value })}
        />
      </Field>
      <Field label={values.kind === 'installment' ? 'Valor da parcela' : 'Valor'}>
        <MoneyInput required value={values.amount} onChange={(event) => set({ amount: event.target.value })} />
      </Field>
      <Field label="Cartão ou origem">
        <Select value={values.sourceId} onChange={(event) => set({ sourceId: event.target.value })}>
          {form.availableSources.map((source) => (
            <option key={source.id} value={source.id}>
              {source.name}
            </option>
          ))}
        </Select>
      </Field>
      {!entry && (
        <Choice legend="Repetição" name="kind" options={KINDS} value={values.kind} onChange={(kind) => set({ kind })} />
      )}
      {values.kind === 'installment' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Parcela atual">
            <TextInput
              type="number"
              min={1}
              max={120}
              required
              value={values.installmentNumber}
              onChange={(event) => set({ installmentNumber: event.target.value })}
            />
          </Field>
          <Field label="Total de parcelas">
            <TextInput
              type="number"
              min={1}
              max={120}
              required
              value={values.installmentTotal}
              onChange={(event) => set({ installmentTotal: event.target.value })}
            />
          </Field>
        </div>
      )}
      {form.repeats && (
        <Choice
          legend="Aplicar em"
          name="scope"
          options={SCOPES}
          value={values.scope}
          onChange={(scope) => set({ scope })}
        />
      )}
    </Form>
  )
}
