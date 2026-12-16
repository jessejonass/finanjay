import type { Metadata } from 'next'
import { Section } from '@/components/Section'
import { getNoteTables } from '@/data/notes-data'
import { formatCents } from '@/domain/money'
import { sumBy } from '@/domain/sum'
import { NewNoteTableButton, NoteRowButton, NoteRowPencil, NoteTablePencil } from '@/features/notes/NoteButtons'

export const metadata: Metadata = { title: 'Anotações' }

export default async function NotesPage() {
  const tables = await getNoteTables()

  return (
    <main className="mx-auto max-w-7xl px-4 pt-8 pb-24 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Anotações</h1>
          <p className="mt-1 text-soft">Não entram em nenhum cálculo dos meses.</p>
        </div>
        <NewNoteTableButton />
      </div>
      {tables.length === 0 && <p className="text-soft">Crie uma tabela para somar valores à parte.</p>}
      <div className="grid items-start gap-9 md:grid-cols-2 lg:grid-cols-3">
        {tables.map((table) => (
          <Section
            key={table.id}
            title={table.title}
            tone="people"
            note={<NoteTablePencil table={{ id: table.id, title: table.title }} />}
            total={formatCents(sumBy(table.rows, (row) => row.amountCents))}
          >
            <ul>
              {table.rows.map((row) => (
                <li key={row.id} className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-1">
                  <NoteRowButton noteTableId={table.id} row={row} />
                  <span className="ml-auto font-medium">{formatCents(row.amountCents)}</span>
                  <NoteRowPencil noteTableId={table.id} row={row} />
                </li>
              ))}
            </ul>
            <NoteRowButton noteTableId={table.id} />
          </Section>
        ))}
      </div>
    </main>
  )
}
