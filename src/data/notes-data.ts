import 'server-only'
import { demoNoteTables } from '@/demo/demo-account'
import { isVisitor } from './current-user'
import { unwrap } from './month-view'
import { createSupabaseServer } from './supabase-server'

export type NoteRow = { id: string; description: string; amountCents: number }
export type NoteTable = { id: string; title: string; rows: NoteRow[] }

export async function getNoteTables(): Promise<NoteTable[]> {
  if (await isVisitor()) return demoNoteTables
  const db = await createSupabaseServer()
  const [tables, rows] = await Promise.all([
    db.from('note_tables').select().order('created_at').then(unwrap),
    db.from('note_rows').select().order('created_at').then(unwrap),
  ])
  return tables.map(({ id, title }) => ({
    id,
    title,
    rows: rows
      .filter((row) => row.note_table_id === id)
      .map((row) => ({ id: row.id, description: row.description, amountCents: row.amount_cents })),
  }))
}
