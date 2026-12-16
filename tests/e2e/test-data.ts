import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../src/data/database.types'
import { unwrap as must } from '../../src/data/month-view'

export { must }

export type Db = SupabaseClient<Database>

// Children first, since history blocks deleting people and cards.
const TABLES = [
  'note_tables', 'standalone_offsets', 'paychecks', 'person_invoices', 'monthly_bills',
  'purchases', 'months', 'people', 'bill_sources', 'banks',
] as const

let client: Db | undefined

async function signedIn(): Promise<Db> {
  if (client) return client
  const db: Db = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  )
  const { error } = await db.auth.signInWithPassword({
    email: process.env.E2E_EMAIL!,
    password: process.env.E2E_PASSWORD!,
  })
  if (error) throw error
  client = db
  return db
}

/** Leaves the test account empty. */
export async function resetAccount(): Promise<Db> {
  const db = await signedIn()
  must(await db.from('months').update({ is_closed: false }).eq('is_closed', true))
  for (const table of TABLES) must(await db.from(table).delete().not('id', 'is', null))
  return db
}

export type Scenario = { visaId: string; nuId: string; anaId: string; biaId: string; mensalId: string }

/**
 * December with bills 1.600,00, people 400,00 and reserved 150,00: my invoice is 1.050,00
 * and the paycheck ends 450,00 short. The NuBank bill is smaller than what Bia owes on it.
 */
export async function createScenario(db: Db): Promise<Scenario> {
  const month = '2026-12'
  must(await db.rpc('create_first_month', { p_month: month }))

  const source = async (name: string, kind: 'card' | 'fixed', cents: number) => {
    const id = must(await db.rpc('create_bill_source', { p_name: name, p_kind: kind, p_color: '#215a6c' }))
    must(await db.from('monthly_bills').update({ amount_cents: cents }).eq('source_id', id))
    return id
  }
  const visaId = await source('Visa', 'card', 1000_00)
  const nuId = await source('NuBank', 'card', 100_00)
  await source('Aluguel', 'fixed', 500_00)

  const bank = async (name: string) =>
    must(await db.from('banks').insert({ name, color: '#ffc8aa' }).select().single()).id
  const interId = await bank('Inter')
  const c6Id = await bank('C6')

  const person = async (name: string) => must(await db.from('people').insert({ name }).select().single()).id
  const anaId = await person('Ana')
  const biaId = await person('Bia')

  const purchase = async (
    personId: string,
    sourceId: string,
    description: string,
    kind: 'single' | 'installment' | 'recurring',
    cents: number,
  ) =>
    must(
      await db.rpc('create_purchase', {
        p_person_id: personId,
        p_source_id: sourceId,
        p_description: description,
        p_kind: kind,
        p_amount_cents: cents,
        p_month: month,
        p_installment_number: kind === 'installment' ? 4 : null,
        p_installment_total: kind === 'installment' ? 6 : null,
      }),
    )
  await purchase(anaId, visaId, 'Geladeira', 'installment', 200_00)
  await purchase(anaId, visaId, 'Streaming', 'recurring', 50_00)
  await purchase(biaId, nuId, 'Passagem', 'single', 150_00)

  const mensal = must(
    await db.from('paychecks').insert({ month, name: 'Mensal', amount_cents: 2000_00, position: 0 }).select().single(),
  )
  const item = { paycheck_id: mensal.id, month }
  must(
    await db.from('paycheck_items').insert([
      { ...item, kind: 'my_invoice', description: 'Minha fatura', bank_id: interId, amount_cents: 0, offset_cents: 0, position: 0 },
      { ...item, kind: 'regular', description: 'Mercado', bank_id: c6Id, amount_cents: 500_00, offset_cents: 100_00, position: 1 },
      { ...item, kind: 'regular', description: 'Viagem', bank_id: interId, amount_cents: 900_00, offset_cents: 0, position: 2 },
    ]),
  )
  must(await db.from('standalone_offsets').insert({ month, description: 'Adiantado', amount_cents: 50_00 }))

  return { visaId, nuId, anaId, biaId, mensalId: mensal.id }
}
