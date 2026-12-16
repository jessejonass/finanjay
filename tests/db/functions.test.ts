import type { Transaction } from '@electric-sql/pglite'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { createTestDb, insertId, USER_A, type TestDb } from './setup'

let db: TestDb
let personId: string
let cardId: string
let fixedId: string

const asA = <T>(run: (tx: Transaction) => Promise<T>) => db.asUser(USER_A, run)
const select = <T>(sql: string, params: unknown[] = []) => asA(async (tx) => (await tx.query<T>(sql, params)).rows)
const call = (sql: string, params: unknown[] = []) => asA((tx) => tx.query(`select ${sql}`, params))

beforeAll(async () => {
  db = await createTestDb()
})

afterAll(() => db.close())

beforeEach(async () => {
  await db.reset()
  await call(`create_first_month('2026-12')`)
  await asA(async (tx) => {
    personId = await insertId(tx, `insert into people (name) values ('Ana')`)
    cardId = await newSource(tx, 'Visa', 'card')
    fixedId = await newSource(tx, 'Aluguel', 'fixed')
    await tx.query(`update monthly_bills set amount_cents = 70000`)
  })
})

async function newSource(tx: Transaction, name: string, kind: string) {
  const { rows } = await tx.query<{ id: string }>(`select create_bill_source($1, $2, '#112233') as id`, [name, kind])
  return rows[0].id
}

type PurchaseInput = { kind?: string; month?: string; number?: number | null; total?: number | null }

async function newPurchase({ kind = 'single', month = '2026-12', number = null, total = null }: PurchaseInput = {}) {
  const rows = await select<{ id: string }>(
    `select create_purchase($1, $2, 'Compra', $3, 5000, $4, $5, $6) as id`,
    [personId, cardId, kind, month, number, total],
  )
  return rows[0].id
}

type EntryRow = { id: string; month: string; amount_cents: number; installment_number: number | null }
const entriesOf = (purchaseId: string) =>
  select<EntryRow>(
    `select id, month, amount_cents, installment_number from purchase_entries where purchase_id = $1 order by month`,
    [purchaseId],
  )
const entryIn = async (purchaseId: string, month: string) =>
  (await entriesOf(purchaseId)).find((entry) => entry.month === month)!.id

const updateEntry = (entryId: string, scope: string, amount: number) =>
  call(`update_entry($1, $2, $3, 'Nova', $4)`, [entryId, scope, cardId, amount])

test('creates a single first month', async () => {
  await expect(call(`create_first_month('2026-11')`)).rejects.toThrow('month_exists')
  expect(await select('select month from months')).toEqual([{ month: '2026-12' }])
})

test('generates the remaining installments, even for months not created yet', async () => {
  const id = await newPurchase({ kind: 'installment', number: 4, total: 6 })
  expect((await entriesOf(id)).map((e) => [e.month, e.installment_number])).toEqual([
    ['2026-12', 4],
    ['2027-01', 5],
    ['2027-02', 6],
  ])
})

test('rejects an installment number beyond the total', async () => {
  await expect(newPurchase({ kind: 'installment', number: 7, total: 6 })).rejects.toThrow('invalid_installment')
})

test('copies what repeats into the next month and blanks the rest', async () => {
  await newPurchase({ kind: 'recurring' })
  await newPurchase()
  await asA(async (tx) => {
    const monthly = await insertId(
      tx,
      `insert into paychecks (month, name, amount_cents, position) values ('2026-12', 'Mensal', 365000, 0)`,
    )
    await insertId(
      tx,
      `insert into paychecks (month, name, amount_cents, position, repeats_monthly)
       values ('2026-12', '13o', 300000, 1, false)`,
    )
    await tx.query(
      `insert into paycheck_items (paycheck_id, month, kind, description, amount_cents, offset_cents, is_paid, position)
       values ($1, '2026-12', 'my_invoice', 'Fatura', 0, 0, true, 0),
              ($1, '2026-12', 'regular', 'Viagem', 100000, 15000, true, 1)`,
      [monthly],
    )
    await tx.query(`insert into standalone_offsets (month, description, amount_cents) values ('2026-12', 'Avulso', 1)`)
  })

  await call(`create_next_month('2027-01')`)

  expect(
    await select(`select source_id, amount_cents from monthly_bills where month = '2027-01' order by amount_cents`),
  ).toEqual([
    { source_id: fixedId, amount_cents: 70000 },
    { source_id: cardId, amount_cents: null },
  ])
  expect(await select(`select name, amount_cents from paychecks where month = '2027-01'`)).toEqual([
    { name: 'Mensal', amount_cents: 365000 },
  ])
  expect(
    await select(
      `select kind, amount_cents, offset_cents, is_paid from paycheck_items where month = '2027-01' order by position`,
    ),
  ).toEqual([
    { kind: 'my_invoice', amount_cents: 0, offset_cents: 0, is_paid: false },
    { kind: 'regular', amount_cents: 100000, offset_cents: 15000, is_paid: false },
  ])
  expect(await select(`select 1 from standalone_offsets where month = '2027-01'`)).toEqual([])
  expect(await select(`select amount_cents from purchase_entries where month = '2027-01'`)).toEqual([
    { amount_cents: 5000 },
  ])
})

test('does not create two months on a double click', async () => {
  await call(`create_next_month('2027-01')`)
  await expect(call(`create_next_month('2027-01')`)).rejects.toThrow('month_exists')
  await expect(call(`create_next_month('2027-03')`)).rejects.toThrow('invalid_month')
  expect(await select('select month from months order by month')).toEqual([{ month: '2026-12' }, { month: '2027-01' }])
})

test('leaves archived sources out of the next month', async () => {
  await asA((tx) => tx.query(`update bill_sources set is_archived = true where id = $1`, [fixedId]))
  await call(`create_next_month('2027-01')`)
  expect(await select(`select source_id from monthly_bills where month = '2027-01'`)).toEqual([{ source_id: cardId }])
})

test('keeps months independent once created', async () => {
  await asA((tx) =>
    tx.query(`insert into paychecks (month, name, amount_cents, position) values ('2026-12', 'Mensal', 100, 0)`),
  )
  await call(`create_next_month('2027-01')`)
  await asA(async (tx) => {
    await tx.query(`update monthly_bills set amount_cents = 1 where month = '2026-12'`)
    await tx.query(`update paychecks set amount_cents = 1 where month = '2026-12'`)
  })
  expect(await select(`select amount_cents from monthly_bills where month = '2027-01' and source_id = $1`, [fixedId])).toEqual([
    { amount_cents: 70000 },
  ])
  expect(await select(`select amount_cents from paychecks where month = '2027-01'`)).toEqual([{ amount_cents: 100 }])
})

test('adds a new recurring purchase to every open month that already exists', async () => {
  await call(`create_next_month('2027-01')`)
  const id = await newPurchase({ kind: 'recurring' })
  expect((await entriesOf(id)).map((e) => e.month)).toEqual(['2026-12', '2027-01'])
})

test('edits only this month, or this and the next ones', async () => {
  const id = await newPurchase({ kind: 'installment', number: 1, total: 3 })
  await updateEntry(await entryIn(id, '2026-12'), 'this', 100)
  expect((await entriesOf(id)).map((e) => e.amount_cents)).toEqual([100, 5000, 5000])
  await updateEntry(await entryIn(id, '2027-01'), 'this_and_next', 200)
  expect((await entriesOf(id)).map((e) => e.amount_cents)).toEqual([100, 200, 200])
})

test('uses the edited value of a recurring purchase in months created later', async () => {
  const id = await newPurchase({ kind: 'recurring' })
  await updateEntry(await entryIn(id, '2026-12'), 'this_and_next', 7000)
  await call(`create_next_month('2027-01')`)
  expect((await entriesOf(id)).map((e) => e.amount_cents)).toEqual([7000, 7000])
})

test('never touches closed months when editing or deleting forward', async () => {
  const id = await newPurchase({ kind: 'installment', number: 1, total: 3 })
  await call(`create_next_month('2027-01')`)
  await call(`set_month_closed('2027-01', true)`)

  await updateEntry(await entryIn(id, '2026-12'), 'this_and_next', 100)
  expect((await entriesOf(id)).map((e) => e.amount_cents)).toEqual([100, 5000, 100])

  await call(`delete_entry($1, 'this_and_next')`, [await entryIn(id, '2026-12')])
  expect((await entriesOf(id)).map((e) => e.month)).toEqual(['2027-01'])
})

test('refuses to edit an entry of a closed month', async () => {
  const id = await newPurchase()
  await call(`set_month_closed('2026-12', true)`)
  await expect(updateEntry(await entryIn(id, '2026-12'), 'this_and_next', 1)).rejects.toThrow('month_closed')
  await expect(call(`delete_entry($1, 'this_and_next')`, [await entryIn(id, '2026-12')])).rejects.toThrow('month_closed')
})

test('ends a recurring purchase without changing the past', async () => {
  const id = await newPurchase({ kind: 'recurring' })
  await call(`create_next_month('2027-01')`)
  await call(`delete_entry($1, 'this_and_next')`, [await entryIn(id, '2027-01')])
  await call(`create_next_month('2027-02')`)
  expect((await entriesOf(id)).map((e) => e.month)).toEqual(['2026-12'])
})

test('skips one month of a recurring purchase and keeps it going', async () => {
  const id = await newPurchase({ kind: 'recurring' })
  await call(`delete_entry($1, 'this')`, [await entryIn(id, '2026-12')])
  await call(`create_next_month('2027-01')`)
  expect((await entriesOf(id)).map((e) => e.month)).toEqual(['2027-01'])
})

test('removes the purchase when nothing is left of it', async () => {
  const single = await newPurchase()
  const recurring = await newPurchase({ kind: 'recurring' })
  await call(`delete_entry($1, 'this')`, [await entryIn(single, '2026-12')])
  await call(`delete_entry($1, 'this_and_next')`, [await entryIn(recurring, '2026-12')])
  expect(await select('select id from purchases')).toEqual([])
})

test('gives new sources a blank bill in the latest open month, except PIX', async () => {
  await call(`create_next_month('2027-01')`)
  const [pix, master] = await asA(async (tx) => [
    await newSource(tx, 'PIX', 'no_bill'),
    await newSource(tx, 'Master', 'card'),
  ])
  expect(await select(`select month, amount_cents from monthly_bills where source_id = $1`, [master])).toEqual([
    { month: '2027-01', amount_cents: null },
  ])
  expect(await select(`select 1 from monthly_bills where source_id = $1`, [pix])).toEqual([])

  await call(`set_month_closed('2027-01', true)`)
  await expect(asA((tx) => newSource(tx, 'Elo', 'card'))).resolves.toBeDefined()
})

test('reorders the items of a paycheck', async () => {
  const [paycheckId, first, second] = await asA(async (tx) => {
    const paycheck = await insertId(
      tx,
      `insert into paychecks (month, name, amount_cents, position) values ('2026-12', 'Mensal', 1, 0)`,
    )
    const add = (name: string, position: number) =>
      insertId(
        tx,
        `insert into paycheck_items (paycheck_id, month, description, position) values ($1, '2026-12', $2, $3)`,
        [paycheck, name, position],
      )
    return [paycheck, await add('A', 0), await add('B', 1)]
  })
  await call(`reorder_items($1, $2::uuid[])`, [paycheckId, [second, first]])
  expect(await select('select description from paycheck_items order by position')).toEqual([
    { description: 'B' },
    { description: 'A' },
  ])
})

test('deletes a source that was never used and archives one that was', async () => {
  const unused = await asA((tx) => newSource(tx, 'Elo', 'card'))
  expect(await select(`select remove_bill_source($1) as result`, [unused])).toEqual([{ result: 'deleted' }])
  expect(await select(`select 1 from bill_sources where id = $1`, [unused])).toEqual([])

  await newPurchase()
  expect(await select(`select remove_bill_source($1) as result`, [cardId])).toEqual([{ result: 'archived' }])
  expect(await select(`select is_archived from bill_sources where id = $1`, [cardId])).toEqual([{ is_archived: true }])
})

test('archives a source with a bill amount even without purchases', async () => {
  expect(await select(`select remove_bill_source($1) as result`, [fixedId])).toEqual([{ result: 'archived' }])
  expect(await select(`select amount_cents from monthly_bills where source_id = $1`, [fixedId])).toEqual([
    { amount_cents: 70000 },
  ])
})

test('archives an unused source that has a blank bill in a closed month', async () => {
  const unused = await asA((tx) => newSource(tx, 'Elo', 'card'))
  await call(`set_month_closed('2026-12', true)`)
  expect(await select(`select remove_bill_source($1) as result`, [unused])).toEqual([{ result: 'archived' }])
})

test('names the closed month when an installment would land on it', async () => {
  await call(`create_next_month('2027-01')`)
  await call(`set_month_closed('2027-01', true)`)
  await expect(newPurchase({ kind: 'installment', number: 1, total: 3 })).rejects.toMatchObject({
    message: 'installment_month_closed',
    detail: '2027-01',
  })
  expect(await select('select id from purchases')).toEqual([])
})

test('deletes only the latest month, keeping installments and the purchases that repeat', async () => {
  const installment = await newPurchase({ kind: 'installment', number: 1, total: 3 })
  const recurring = await newPurchase({ kind: 'recurring' })
  await call(`create_next_month('2027-01')`)
  const january = await newPurchase({ month: '2027-01' })
  await asA(async (tx) => {
    await tx.query(`insert into paychecks (month, name, amount_cents, position) values ('2027-01', 'Extra', 1, 5)`)
    await tx.query(`insert into person_invoices (person_id, month, status) values ($1, '2027-01', 'unpaid')`, [personId])
    await tx.query(`insert into standalone_offsets (month, description, amount_cents) values ('2027-01', 'x', 1)`)
  })

  await expect(call(`delete_last_month('2026-12')`)).rejects.toThrow('not_last_month')
  await call(`delete_last_month('2027-01')`)

  expect(await select('select month from months')).toEqual([{ month: '2026-12' }])
  for (const table of ['monthly_bills', 'paychecks', 'person_invoices', 'standalone_offsets']) {
    expect(await select(`select 1 from ${table} where month = '2027-01'`), table).toEqual([])
  }
  expect((await entriesOf(installment)).map((e) => e.month)).toEqual(['2026-12', '2027-01', '2027-02'])
  expect((await entriesOf(recurring)).map((e) => e.month)).toEqual(['2026-12'])
  expect(await select('select id from purchases where id = $1', [january])).toEqual([])

  await call(`create_next_month('2027-01')`)
  expect((await entriesOf(recurring)).map((e) => e.month)).toEqual(['2026-12', '2027-01'])
})

test('refuses to delete a closed month', async () => {
  await call(`set_month_closed('2026-12', true)`)
  await expect(call(`delete_last_month('2026-12')`)).rejects.toThrow('month_closed')
})
