import type { SupabaseClient } from '@supabase/supabase-js'
import type { MonthKey } from '@/domain/month'
import { resolvePersonInvoices } from '@/domain/person-invoices'
import type { PersonInvoice } from '@/domain/types'
import type { Database } from './database.types'
import { loadEntries, loadInvoiceRecords, loadMonths, loadRegistry, type MonthEntry, type MonthStatus, type Person, type Registry } from './month-view'

export type PersonView = Registry & {
  person: Person
  months: MonthStatus[]
  /** Every entry of the person, including months not created yet. */
  entries: MonthEntry[]
  invoices: PersonInvoice[]
}

export async function loadPersonView(db: SupabaseClient<Database>, personId: string): Promise<PersonView | null> {
  const registryPromise = loadRegistry(db)
  const [registry, months, allEntries, records] = await Promise.all([
    registryPromise,
    loadMonths(db),
    registryPromise.then(({ sources }) => loadEntries(db, sources)),
    loadInvoiceRecords(db),
  ])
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

export function invoiceOf(view: PersonView, month: MonthKey): PersonInvoice | null {
  return view.invoices.find((invoice) => invoice.month === month) ?? null
}
