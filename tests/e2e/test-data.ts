import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../src/data/database.types'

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

export function must<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(error.message)
  return data as T
}

/** Leaves the test account empty. */
export async function resetAccount(): Promise<Db> {
  const db = await signedIn()
  must(await db.from('months').update({ is_closed: false }).eq('is_closed', true))
  for (const table of TABLES) must(await db.from(table).delete().not('id', 'is', null))
  return db
}
