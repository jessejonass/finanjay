import type { MonthKey } from '@/domain/month'
import { summarizeMonth } from '@/domain/month-summary'
import type { Entry, InvoiceRecord, MonthSummary, Paycheck, SourceKind } from '@/domain/types'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, PurchaseKind } from './database.types'

export type Person = { id: string; name: string; isArchived: boolean }
export type Bank = { id: string; name: string; color: string; isArchived: boolean }
export type BillSource = Bank & { kind: SourceKind }
export type MonthEntry = Entry & { purchaseKind: PurchaseKind }
export type MonthPaycheck = Paycheck & { repeatsMonthly: boolean }
export type StandaloneOffset = { id: string; description: string; amountCents: number }
export type MonthStatus = { month: MonthKey; isClosed: boolean }

export type Registry = { people: Person[]; sources: BillSource[]; banks: Bank[] }

export type MonthView = Registry & {
  month: MonthKey
  isClosed: boolean
  months: MonthStatus[]
  entries: MonthEntry[]
  paychecks: MonthPaycheck[]
  standaloneOffsets: StandaloneOffset[]
  summary: MonthSummary
}

/** What every month and person page reads, across all months. */
export type History = {
  registry: Registry
  months: MonthStatus[]
  entries: MonthEntry[]
  records: InvoiceRecord[]
}

/** What belongs to a single month. */
export type MonthContent = {
  bills: { sourceId: string; amountCents: number | null }[]
  paychecks: MonthPaycheck[]
  standaloneOffsets: StandaloneOffset[]
}

type Db = SupabaseClient<Database>
type Result<T> = { data: T; error: null } | { data: unknown; error: { message: string } }

export function unwrap<R extends Result<unknown>>(result: R): Extract<R, { error: null }>['data'] {
  if (result.error) throw new Error(result.error.message)
  return result.data
}

const PAGE_SIZE = 1000

/** Supabase cuts every response at 1000 rows, which a few years of entries would exceed. */
async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<Result<T[]>>): Promise<T[]> {
  const rows: T[] = []
  for (;;) {
    const batch = unwrap(await page(rows.length, rows.length + PAGE_SIZE - 1))
    rows.push(...batch)
    if (batch.length < PAGE_SIZE) return rows
  }
}

export async function loadRegistry(db: Db): Promise<Registry> {
  const [people, sources, banks] = await Promise.all([
    db.from('people').select().order('created_at'),
    db.from('bill_sources').select().order('created_at'),
    db.from('banks').select().order('created_at'),
  ])
  return {
    people: unwrap(people).map((row) => ({ id: row.id, name: row.name, isArchived: row.is_archived })),
    sources: unwrap(sources).map((row) => ({
      id: row.id,
      name: row.name,
      kind: row.kind,
      color: row.color,
      isArchived: row.is_archived,
    })),
    banks: unwrap(banks).map((row) => ({ id: row.id, name: row.name, color: row.color, isArchived: row.is_archived })),
  }
}

export async function loadMonths(db: Db): Promise<MonthStatus[]> {
  const rows = unwrap(await db.from('months').select().order('month'))
  return rows.map((row) => ({ month: row.month, isClosed: row.is_closed }))
}

async function loadEntries(db: Db, sources: BillSource[]): Promise<MonthEntry[]> {
  const [entries, purchases] = await Promise.all([
    fetchAll((from, to) => db.from('purchase_entries').select().order('id').range(from, to)),
    fetchAll((from, to) => db.from('purchases').select().order('created_at').order('id').range(from, to)),
  ])
  const purchaseById = new Map(purchases.map((purchase, position) => [purchase.id, { ...purchase, position }]))
  const kindBySource = new Map(sources.map((source) => [source.id, source.kind]))

  // Entries copied into a month share the same timestamp, so the purchase decides the order.
  entries.sort((a, b) => purchaseById.get(a.purchase_id)!.position - purchaseById.get(b.purchase_id)!.position)

  return entries.map((row) => {
    const purchase = purchaseById.get(row.purchase_id)!
    return {
      id: row.id,
      personId: row.person_id,
      month: row.month,
      sourceId: row.source_id,
      sourceKind: kindBySource.get(row.source_id)!,
      description: row.description,
      amountCents: row.amount_cents,
      installmentNumber: row.installment_number,
      installmentTotal: purchase.installment_total,
      purchaseKind: purchase.kind,
    }
  })
}

async function loadInvoiceRecords(db: Db): Promise<InvoiceRecord[]> {
  const rows = await fetchAll((from, to) => db.from('person_invoices').select().order('id').range(from, to))
  return rows.map((row) => ({
    personId: row.person_id,
    month: row.month,
    status: row.status,
    paidCents: row.paid_cents,
  }))
}

export async function loadHistory(db: Db): Promise<History> {
  const registryPromise = loadRegistry(db)
  const [registry, months, entries, records] = await Promise.all([
    registryPromise,
    loadMonths(db),
    registryPromise.then(({ sources }) => loadEntries(db, sources)),
    loadInvoiceRecords(db),
  ])
  return { registry, months, entries, records }
}

async function loadMonthContent(db: Db, month: MonthKey): Promise<MonthContent> {
  const [bills, paychecks, items, offsets] = await Promise.all([
    db.from('monthly_bills').select().eq('month', month).then(unwrap),
    db.from('paychecks').select().eq('month', month).order('position').then(unwrap),
    db.from('paycheck_items').select().eq('month', month).order('position').then(unwrap),
    db.from('standalone_offsets').select().eq('month', month).order('created_at').then(unwrap),
  ])
  return {
    bills: bills.map((row) => ({ sourceId: row.source_id, amountCents: row.amount_cents })),
    paychecks: paychecks.map((row) => ({
      id: row.id,
      name: row.name,
      amountCents: row.amount_cents,
      repeatsMonthly: row.repeats_monthly,
      items: items
        .filter((item) => item.paycheck_id === row.id)
        .map((item) => ({
          id: item.id,
          kind: item.kind,
          description: item.description,
          bankId: item.bank_id,
          amountCents: item.amount_cents,
          offsetCents: item.offset_cents,
          isPaid: item.is_paid,
        })),
    })),
    standaloneOffsets: offsets.map((row) => ({
      id: row.id,
      description: row.description,
      amountCents: row.amount_cents,
    })),
  }
}

/** Returns null for a month that was not created. */
export function buildMonthView(month: MonthKey, history: History, content: MonthContent | undefined): MonthView | null {
  const { registry, months, entries, records } = history
  const current = months.find((item) => item.month === month)
  if (!current || !content) return null

  const { bills, paychecks, standaloneOffsets } = content
  const billBySource = new Map(bills.map((bill) => [bill.sourceId, bill]))

  const summary = summarizeMonth({
    month,
    months: months.map((item) => item.month).filter((item) => item <= month),
    entries,
    records,
    bills: registry.sources.flatMap(({ id, kind }) => {
      const bill = billBySource.get(id)
      return bill && kind !== 'no_bill' ? [{ sourceId: id, kind, amountCents: bill.amountCents }] : []
    }),
    paychecks,
    standaloneOffsetsCents: standaloneOffsets.map((offset) => offset.amountCents),
  })
  const personOrder = new Map(registry.people.map((person, index) => [person.id, index]))
  summary.invoices.sort((a, b) => personOrder.get(a.personId)! - personOrder.get(b.personId)!)

  return {
    ...registry,
    month,
    isClosed: current.isClosed,
    months,
    entries: entries.filter((entry) => entry.month === month),
    paychecks,
    standaloneOffsets,
    summary,
  }
}

/** Takes the client as a parameter so scripts can reuse it outside Next. */
export async function loadMonthView(db: Db, month: MonthKey): Promise<MonthView | null> {
  const [history, content] = await Promise.all([loadHistory(db), loadMonthContent(db, month)])
  return buildMonthView(month, history, content)
}
