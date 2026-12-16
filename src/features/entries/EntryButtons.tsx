'use client'

import { ModalButton } from '@/components/Modal'
import type { BillSource, MonthEntry, Person } from '@/data/month-view'
import type { MonthKey } from '@/domain/month'
import { EntryForm } from './EntryForm'

type Shared = { month: MonthKey; people: Person[]; sources: BillSource[] }

export function NewEntryButton({ className, personId, ...shared }: Shared & { className: string; personId?: string }) {
  return (
    <ModalButton label="Novo lançamento" title="Novo lançamento" className={className}>
      {(close) => <EntryForm {...shared} personId={personId} onDone={close} />}
    </ModalButton>
  )
}

export function EditEntryButton({ entry, ...shared }: Shared & { entry: MonthEntry }) {
  return (
    <ModalButton
      label={entry.description}
      ariaLabel={`Editar ${entry.description}`}
      title="Editar lançamento"
      className="min-h-8 text-left underline decoration-line decoration-2 underline-offset-4 hover:decoration-soft"
    >
      {(close) => <EntryForm {...shared} entry={entry} onDone={close} />}
    </ModalButton>
  )
}
