'use client'

import { useState } from 'react'
import { deleteNoteRow, deleteNoteTable, saveNoteRow, saveNoteTable } from '@/actions/notes'
import { AmountForm, type AmountItem } from '@/components/AmountForm'
import { buttonStyles, editableStyles } from '@/components/button'
import { ConfirmButton, Field, Form, TextInput } from '@/components/form'
import { ModalButton } from '@/components/Modal'
import { PencilButton } from '@/components/PencilButton'
import { useAction } from '@/components/use-action'

type TableItem = { id: string; title: string }

function NoteTableForm({ table, onDone }: { table?: TableItem; onDone: () => void }) {
  const [title, setTitle] = useState(table?.title ?? '')
  const save = useAction(saveNoteTable, onDone)
  const removal = useAction(deleteNoteTable, onDone)
  const isPending = save.isPending || removal.isPending

  return (
    <Form
      onSubmit={() => save.run({ id: table?.id, title })}
      onCancel={onDone}
      isPending={isPending}
      error={save.error ?? removal.error}
      danger={
        table && (
          <ConfirmButton
            label="Apagar"
            confirmLabel="Confirmar exclusão"
            disabled={isPending}
            onConfirm={() => removal.run({ id: table.id })}
          />
        )
      }
    >
      <Field label="Título">
        <TextInput required maxLength={60} value={title} onChange={(event) => setTitle(event.target.value)} />
      </Field>
    </Form>
  )
}

export function NewNoteTableButton() {
  return (
    <ModalButton label="Nova tabela" title="Nova tabela" className={buttonStyles.primary}>
      {(close) => <NoteTableForm onDone={close} />}
    </ModalButton>
  )
}

export function NoteTablePencil({ table }: { table: TableItem }) {
  return (
    <PencilButton label={`Editar ${table.title}`} title="Editar tabela">
      {(close) => <NoteTableForm table={table} onDone={close} />}
    </PencilButton>
  )
}

const EDIT_ROW_TITLE = 'Editar linha'

type NoteRowProps = { noteTableId: string; row?: AmountItem }

function NoteRowForm({ noteTableId, row, onDone }: NoteRowProps & { onDone: () => void }) {
  return (
    <AmountForm
      item={row}
      onSave={(input) => saveNoteRow({ ...input, noteTableId })}
      onRemove={deleteNoteRow}
      onDone={onDone}
    />
  )
}

export function NoteRowButton(props: NoteRowProps) {
  const { row } = props
  return (
    <ModalButton
      label={row?.description ?? 'Adicionar linha'}
      title={row ? EDIT_ROW_TITLE : 'Adicionar linha'}
      className={row ? editableStyles : 'min-h-11 px-1 font-medium text-people-ink'}
    >
      {(close) => <NoteRowForm {...props} onDone={close} />}
    </ModalButton>
  )
}

export function NoteRowPencil(props: { noteTableId: string; row: AmountItem }) {
  return (
    <PencilButton label={`Editar ${props.row.description}`} title={EDIT_ROW_TITLE}>
      {(close) => <NoteRowForm {...props} onDone={close} />}
    </PencilButton>
  )
}
