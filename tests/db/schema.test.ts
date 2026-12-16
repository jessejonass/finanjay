import type { Transaction } from '@electric-sql/pglite'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { createTestDb, insertId, USER_A, USER_B, type TestDb } from './setup'

const TABLES = [
  'bill_sources', 'banks', 'people', 'months', 'monthly_bills', 'purchases', 'purchase_entries',
  'person_invoices', 'paychecks', 'paycheck_items', 'standalone_offsets', 'note_tables', 'note_rows',
]

let db: TestDb
let personId: string
let sourceId: string
let paycheckId: string

beforeAll(async () => {
  db = await createTestDb()
})

afterAll(() => db.close())

beforeEach(async () => {
  await db.reset()
  await db.asUser(USER_A, async (tx) => {
    await tx.query(`insert into months (month) values ('2026-12')`)
    personId = await insertId(tx, `insert into people (name) values ('Ana')`)
    sourceId = await insertId(tx, `insert into bill_sources (name, kind, color) values ('Visa', 'card', '#112233')`)
    paycheckId = await insertId(
      tx,
      `insert into paychecks (month, name, amount_cents, position) values ('2026-12', 'Mensal', 100000, 0)`,
    )
  })
})

const asA = <T>(run: (tx: Transaction) => Promise<T>) => db.asUser(USER_A, run)

function addEntry(tx: Transaction) {
  return tx.query(
    `with p as (
       insert into purchases (person_id, source_id, description, kind, amount_cents, start_month)
       values ($1, $2, 'Compra', 'single', 1000, '2026-12') returning id
     )
     insert into purchase_entries (purchase_id, person_id, source_id, description, month, amount_cents)
     select id, $1, $2, 'Compra', '2026-12', 1000 from p`,
    [personId, sourceId],
  )
}

function addItem(tx: Transaction, values: { kind?: string; amount?: number; offset?: number }) {
  const { kind = 'regular', amount = 0, offset = 0 } = values
  return tx.query(
    `insert into paycheck_items (paycheck_id, month, kind, description, amount_cents, offset_cents, position)
     values ($1, '2026-12', $2, 'Item', $3, $4, 0)`,
    [paycheckId, kind, amount, offset],
  )
}

test('hides every table from other users and from anonymous visitors', async () => {
  for (const table of TABLES) {
    const count = async (tx: Transaction) =>
      (await tx.query<{ count: number }>(`select count(*)::int as count from ${table}`)).rows[0].count
    expect(await db.asUser(USER_B, count), table).toBe(0)
    expect(await db.asAnon(count).catch(() => 0), table).toBe(0)
  }
})

test('has row level security on every public table', async () => {
  const { rows } = await asA((tx) =>
    tx.query<{ relname: string }>(
      `select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity`,
    ),
  )
  expect(rows.map((row) => row.relname).sort()).toEqual([...TABLES].sort())
})

test('stops a user from changing or creating rows for someone else', async () => {
  await db.asUser(USER_B, (tx) => tx.query(`update people set name = 'Hacked'`))
  const { rows } = await asA((tx) => tx.query<{ name: string }>('select name from people'))
  expect(rows).toEqual([{ name: 'Ana' }])

  await expect(
    db.asUser(USER_B, (tx) => tx.query(`insert into people (user_id, name) values ($1, 'Eva')`, [USER_A])),
  ).rejects.toThrow(/row-level security/)
})

test('rejects invalid months', async () => {
  await expect(asA((tx) => tx.query(`insert into months (month) values ('2026-13')`))).rejects.toThrow(/check/)
})

test('keeps a paid amount only on paid and partial invoices', async () => {
  const save = (status: string, paid: number | null) =>
    asA((tx) =>
      tx.query(
        `insert into person_invoices (person_id, month, status, paid_cents) values ($1, '2026-12', $2, $3)`,
        [personId, status, paid],
      ),
    )
  await expect(save('partial', null)).rejects.toThrow(/check/)
  await expect(save('partial', 0)).rejects.toThrow(/check/)
  await expect(save('unpaid', 500)).rejects.toThrow(/check/)
  await expect(save('open', 500)).rejects.toThrow(/check/)
  await expect(save('paid', 500)).resolves.toBeDefined()
})

test('rejects an offset larger than its item', async () => {
  await expect(asA((tx) => addItem(tx, { amount: 100, offset: 101 }))).rejects.toThrow(/check/)
  await expect(asA((tx) => addItem(tx, { amount: 100, offset: 100 }))).resolves.toBeDefined()
})

test('allows a single automatic invoice item per month, with no typed amount', async () => {
  await expect(asA((tx) => addItem(tx, { kind: 'my_invoice', amount: 100 }))).rejects.toThrow(/check/)
  await asA((tx) => addItem(tx, { kind: 'my_invoice' }))
  await expect(asA((tx) => addItem(tx, { kind: 'my_invoice' }))).rejects.toThrow(/unique/)
})

test('keeps a paycheck item in the same month as its paycheck', async () => {
  await expect(
    asA((tx) =>
      tx.query(
        `insert into paycheck_items (paycheck_id, month, kind, description, amount_cents, position)
         values ($1, '2027-01', 'regular', 'Item', 0, 0)`,
        [paycheckId],
      ),
    ),
  ).rejects.toThrow(/foreign key/)
})

test('blocks every write in a closed month until it is reopened', async () => {
  await asA(addEntry)
  await asA((tx) => tx.query(`update months set is_closed = true`))

  const writes = [
    addEntry,
    (tx: Transaction) => tx.query(`update purchase_entries set amount_cents = 1`),
    (tx: Transaction) => tx.query(`delete from purchase_entries`),
    (tx: Transaction) => tx.query(`update purchase_entries set month = '2027-01'`),
    (tx: Transaction) => tx.query(`update paychecks set amount_cents = 1`),
    (tx: Transaction) => addItem(tx, {}),
    (tx: Transaction) =>
      tx.query(`insert into monthly_bills (month, source_id, amount_cents) values ('2026-12', $1, 1)`, [sourceId]),
    (tx: Transaction) =>
      tx.query(`insert into person_invoices (person_id, month, status) values ($1, '2026-12', 'paid')`, [personId]),
    (tx: Transaction) =>
      tx.query(`insert into standalone_offsets (month, description, amount_cents) values ('2026-12', 'x', 1)`),
  ]
  for (const write of writes) await expect(asA(write)).rejects.toThrow('month_closed')

  await asA((tx) => tx.query(`update months set is_closed = false`))
  await expect(asA(addEntry)).resolves.toBeDefined()
})

test('keeps people and sources that have history', async () => {
  await asA(addEntry)
  await expect(asA((tx) => tx.query('delete from people'))).rejects.toThrow(/foreign key/)
  await expect(asA((tx) => tx.query('delete from bill_sources'))).rejects.toThrow(/foreign key/)
})

test('allows reusing the name of an archived person only', async () => {
  const add = () => asA((tx) => tx.query(`insert into people (name) values ('ana')`))
  await expect(add()).rejects.toThrow(/unique/)
  await asA((tx) => tx.query(`update people set is_archived = true`))
  await expect(add()).resolves.toBeDefined()
})
