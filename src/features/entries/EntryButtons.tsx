'use client'

import { editableStyles } from '@/components/button'
import { ModalButton } from '@/components/Modal'
import { PencilButton } from '@/components/PencilButton'
import type { BillSource, MonthEntry, Person } from '@/data/month-view'
import type { MonthKey } from '@/domain/month'
import { EntryForm } from './EntryForm'

const EDIT_TITLE = 'Editar lançamento'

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
    <ModalButton label={entry.description} title={EDIT_TITLE} className={editableStyles}>
      {(close) => <EntryForm {...shared} entry={entry} onDone={close} />}
    </ModalButton>
  )
}

export function EditEntryPencil({ entry, ...shared }: Shared & { entry: MonthEntry }) {
  return (
    <PencilButton label={`Editar ${entry.description}`} title={EDIT_TITLE}>
      {(close) => <EntryForm {...shared} entry={entry} onDone={close} />}
    </PencilButton>
  )
}
