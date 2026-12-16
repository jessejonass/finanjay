'use client'

import { useState } from 'react'
import { deleteNoteRow, deleteNoteTable, saveNoteRow, saveNoteTable } from '@/actions/notes'
import { AmountForm, type AmountItem } from '@/components/AmountForm'
import { buttonStyles, editableStyles } from '@/components/button'
import { ConfirmButton, Field, Form, TextInput } from '@/components/form'
import { ModalButton } from '@/components/Modal'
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

export function NoteTableButton({ table }: { table?: TableItem }) {
  return (
    <ModalButton
      label={table ? 'Editar' : 'Nova tabela'}
      ariaLabel={table && `Editar ${table.title}`}
      title={table ? 'Editar tabela' : 'Nova tabela'}
      className={table ? 'min-h-8 underline' : buttonStyles.primary}
    >
      {(close) => <NoteTableForm table={table} onDone={close} />}
    </ModalButton>
  )
}

export function NoteRowButton({ noteTableId, row }: { noteTableId: string; row?: AmountItem }) {
  return (
    <ModalButton
      label={row?.description ?? 'Adicionar linha'}
      ariaLabel={row && `Editar ${row.description}`}
      title={row ? 'Editar linha' : 'Adicionar linha'}
      className={row ? editableStyles : 'min-h-11 px-1 font-medium text-people-ink'}
    >
      {(close) => (
        <AmountForm
          item={row}
          onSave={(input) => saveNoteRow({ ...input, noteTableId })}
          onRemove={deleteNoteRow}
          onDone={close}
        />
      )}
    </ModalButton>
  )
}
