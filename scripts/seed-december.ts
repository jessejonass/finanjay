import { deepStrictEqual } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import type { Database, PurchaseKind } from '../src/data/database.types'
import { loadMonthView, unwrap } from '../src/data/month-view'
import { formatCents } from '../src/domain/money'
import type { SourceKind } from '../src/domain/types'

type Seed = {
  month: string
  sources: { name: string; kind: SourceKind; color: string; billCents: number | null }[]
  banks: { name: string; color: string }[]
  people: {
    name: string
    purchases: {
      description: string
      source: string
      kind: PurchaseKind
      amountCents: number
      installmentNumber?: number
      installmentTotal?: number
    }[]
  }[]
  paychecks: {
    name: string
    amountCents: number
    items: {
      kind?: 'my_invoice'
      description: string
      bank: string | null
      amountCents: number
      offsetCents: number
      isPaid: boolean
    }[]
  }[]
  standaloneOffsets: { description: string; amountCents: number }[]
  notes: { title: string; rows: [description: string, amountCents: number][] }[]
  expected: { myInvoiceCents: number; leftoversCents: number[]; peopleCents: number[] }
}

process.loadEnvFile('.env.local')

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const EMAIL = process.env.SEED_EMAIL!

/** Signs in with a one-time link, so the owner's password is never needed here. */
async function signInAsOwner() {
  const admin = createClient(URL, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } })
  const link = unwrap(await admin.auth.admin.generateLink({ type: 'magiclink', email: EMAIL }))
  const db = createClient<Database>(URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  })
  unwrap(await db.auth.verifyOtp({ type: 'magiclink', token_hash: link.properties!.hashed_token }))
  return db
}

const seed: Seed = JSON.parse(readFileSync('private/december-2026.json', 'utf8'))
const { month } = seed
const db = await signInAsOwner()

if (unwrap(await db.from('months').select()).length > 0) {
  console.error('This account already has months. Nothing was changed.')
  process.exit(1)
}

unwrap(await db.rpc('create_first_month', { p_month: month }))

const sourceIds = new Map<string, string>()
for (const { name, kind, color, billCents } of seed.sources) {
  const id = unwrap(await db.rpc('create_bill_source', { p_name: name, p_kind: kind, p_color: color }))
  sourceIds.set(name, id)
  if (billCents !== null) {
    unwrap(await db.from('monthly_bills').update({ amount_cents: billCents }).eq('month', month).eq('source_id', id))
  }
}

const bankIds = new Map<string, string>()
for (const bank of seed.banks) {
  bankIds.set(bank.name, unwrap(await db.from('banks').insert(bank).select().single()).id)
}

for (const { name, purchases } of seed.people) {
  const person = unwrap(await db.from('people').insert({ name }).select().single())
  for (const purchase of purchases) {
    unwrap(
      await db.rpc('create_purchase', {
        p_person_id: person.id,
        p_source_id: sourceIds.get(purchase.source)!,
        p_description: purchase.description,
        p_kind: purchase.kind,
        p_amount_cents: purchase.amountCents,
        p_month: month,
        p_installment_number: purchase.installmentNumber ?? null,
        p_installment_total: purchase.installmentTotal ?? null,
      }),
    )
  }
}

for (const [position, { name, amountCents, items }] of seed.paychecks.entries()) {
  const paycheck = unwrap(
    await db.from('paychecks').insert({ month, name, amount_cents: amountCents, position }).select().single(),
  )
  unwrap(
    await db.from('paycheck_items').insert(
      items.map((item, index) => ({
        paycheck_id: paycheck.id,
        month,
        kind: item.kind ?? 'regular',
        description: item.description,
        bank_id: item.bank ? bankIds.get(item.bank)! : null,
        amount_cents: item.amountCents,
        offset_cents: item.offsetCents,
        is_paid: item.isPaid,
        position: index,
      })),
    ),
  )
}

for (const { description, amountCents } of seed.standaloneOffsets) {
  unwrap(await db.from('standalone_offsets').insert({ month, description, amount_cents: amountCents }))
}

for (const { title, rows } of seed.notes) {
  const table = unwrap(await db.from('note_tables').insert({ title }).select().single())
  for (const [description, amountCents] of rows) {
    unwrap(await db.from('note_rows').insert({ note_table_id: table.id, description, amount_cents: amountCents }))
  }
}

const { summary } = (await loadMonthView(db, month))!
const actual: Seed['expected'] = {
  myInvoiceCents: summary.myInvoice.totalCents,
  leftoversCents: summary.paychecks.map((paycheck) => paycheck.leftoverCents),
  peopleCents: summary.invoices.map((invoice) => invoice.totalCents),
}
console.log(
  [`Minha fatura ${formatCents(actual.myInvoiceCents)}`]
    .concat(seed.paychecks.map(({ name }, index) => `${name} ${formatCents(actual.leftoversCents[index])}`))
    .join(' | '),
)
deepStrictEqual(actual, seed.expected)
console.log('Matches the spreadsheet.')
