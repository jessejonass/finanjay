'use client'

import { editableStyles } from '@/components/button'
import { PencilIcon } from '@/components/icons'
import { ModalButton } from '@/components/Modal'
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

export function EditEntryIconButton({ entry, ...shared }: Shared & { entry: MonthEntry }) {
  return (
    <ModalButton
      label={<PencilIcon />}
      ariaLabel={`Editar ${entry.description}`}
      title={EDIT_TITLE}
      className="-my-1.5 -mr-2 grid size-10 flex-none place-items-center rounded-lg text-soft hover:bg-sheet hover:text-ink"
    >
      {(close) => <EntryForm {...shared} entry={entry} onDone={close} />}
    </ModalButton>
  )
}
