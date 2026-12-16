import type { MonthKey } from '@/domain/month'
import { resolvePersonInvoices } from '@/domain/person-invoices'
import type { PersonInvoice } from '@/domain/types'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { loadHistory, type History, type MonthEntry, type MonthStatus, type Person, type Registry } from './month-view'

export type PersonView = Registry & {
  person: Person
  months: MonthStatus[]
  /** Every entry of the person, including months not created yet. */
  entries: MonthEntry[]
  invoices: PersonInvoice[]
}

export function buildPersonView(personId: string, { registry, months, entries: allEntries, records }: History): PersonView | null {
  const person = registry.people.find((item) => item.id === personId)
  if (!person) return null

  const entries = allEntries.filter((entry) => entry.personId === personId)
  return {
    ...registry,
    person,
    months,
    entries,
    invoices: resolvePersonInvoices(months.map((item) => item.month), entries, records),
  }
}

export async function loadPersonView(db: SupabaseClient<Database>, personId: string): Promise<PersonView | null> {
  return buildPersonView(personId, await loadHistory(db))
}

export function invoiceOf(view: PersonView, month: MonthKey): PersonInvoice | null {
  return view.invoices.find((invoice) => invoice.month === month) ?? null
}
