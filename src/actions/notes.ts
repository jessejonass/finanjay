'use server'

import { idInput, noteRowInput, noteTableInput, type IdInput, type NoteRowInput, type NoteTableInput } from '@/domain/inputs'
import { runAction } from './run-action'

export async function saveNoteTable(input: NoteTableInput) {
  return runAction(noteTableInput, input, (db, { id, title }) =>
    id ? db.from('note_tables').update({ title }).eq('id', id) : db.from('note_tables').insert({ title }),
  )
}

export async function deleteNoteTable(input: IdInput) {
  return runAction(idInput, input, (db, { id }) => db.from('note_tables').delete().eq('id', id))
}

export async function saveNoteRow(input: NoteRowInput) {
  return runAction(noteRowInput, input, (db, { id, noteTableId, description, amountCents }) => {
    const row = { description, amount_cents: amountCents }
    return id
      ? db.from('note_rows').update(row).eq('id', id)
      : db.from('note_rows').insert({ ...row, note_table_id: noteTableId })
  })
}

export async function deleteNoteRow(input: IdInput) {
  return runAction(idInput, input, (db, { id }) => db.from('note_rows').delete().eq('id', id))
}
