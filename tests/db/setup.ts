import { readFile, readdir } from 'node:fs/promises'
import { PGlite, type Transaction } from '@electric-sql/pglite'

const MIGRATIONS = new URL('../../supabase/migrations/', import.meta.url)

// Mirrors the parts of Supabase the migrations rely on.
const SUPABASE_STUB = `
  create role anon;
  create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
`

export const USER_A = '00000000-0000-0000-0000-00000000000a'
export const USER_B = '00000000-0000-0000-0000-00000000000b'

type Run<T> = (tx: Transaction) => Promise<T>

export type TestDb = {
  asUser: <T>(userId: string, run: Run<T>) => Promise<T>
  asAnon: <T>(run: Run<T>) => Promise<T>
  /** Empties every table, far cheaper than booting another Postgres. */
  reset: () => Promise<void>
  close: () => Promise<void>
}

export async function createTestDb(): Promise<TestDb> {
  const db = new PGlite()
  await db.exec(SUPABASE_STUB)
  for (const file of (await readdir(MIGRATIONS)).sort()) {
    await db.exec(await readFile(new URL(file, MIGRATIONS), 'utf8'))
  }
  await db.query('insert into auth.users values ($1), ($2)', [USER_A, USER_B])

  const runAs = <T>(role: 'anon' | 'authenticated', userId: string, run: Run<T>) =>
    db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId])
      await tx.exec(`set local role ${role}`)
      return run(tx)
    })

  return {
    asUser: (userId, run) => runAs('authenticated', userId, run),
    asAnon: (run) => runAs('anon', '', run),
    reset: async () => {
      const { rows } = await db.query<{ tables: string }>(
        `select string_agg(format('public.%I', tablename), ', ') as tables from pg_tables where schemaname = 'public'`,
      )
      await db.exec(`truncate ${rows[0].tables}`)
    },
    close: () => db.close(),
  }
}

export async function insertId(tx: Transaction, sql: string, params: unknown[] = []): Promise<string> {
  const { rows } = await tx.query<{ id: string }>(`${sql} returning id`, params)
  return rows[0].id
}
