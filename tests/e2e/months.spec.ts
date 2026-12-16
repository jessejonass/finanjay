import { expect, test } from '@playwright/test'
import { createScenario, must, resetAccount, type Db, type Scenario } from './test-data'

let db: Db
let scenario: Scenario

test.beforeEach(async () => {
  db = await resetAccount()
})

test('creates the first month', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Mês').fill('2026-12')
  await page.getByRole('button', { name: 'Criar mês' }).click()
  await expect(page).toHaveURL(/\/months\/2026-12$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Minha fatura de dezembro' })).toBeVisible()
})

test.describe('with December ready', () => {
  test.beforeEach(async ({ page }) => {
    scenario = await createScenario(db)
    await page.goto('/months/2026-12')
  })

  test('creates January from December', async ({ page }) => {
    must(await db.from('person_invoices').insert({ person_id: scenario.biaId, month: '2026-12', status: 'unpaid' }))
    await page.reload()
    await page.getByRole('button', { name: 'Criar janeiro' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Cancelar' }).click()
    await expect(dialog).toBeHidden()
    expect(must(await db.from('months').select())).toHaveLength(1)

    await page.getByRole('button', { name: 'Criar janeiro' }).click()
    await dialog.getByRole('button', { name: 'Criar janeiro' }).dblclick()
    await expect(page).toHaveURL(/\/months\/2027-01$/)

    await expect(page.getByText('Falta o valor da fatura: Visa e NuBank.')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Faturas e fixos' })).toContainText('500,00')
    const people = page.getByRole('region', { name: 'Pessoas' })
    await people.getByRole('button', { name: 'Ana' }).click()
    await expect(people.getByText('5/6')).toBeVisible()
    await people.getByRole('button', { name: 'Bia' }).click()
    await expect(people.getByText('Ficou de dezembro')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Mensal' })).toContainText('0 de 3 pagos')
    expect(must(await db.from('months').select())).toHaveLength(2)

    // Changes in December reach January only through what someone still owes.
    must(await db.from('paychecks').update({ amount_cents: 1 }).eq('month', '2026-12'))
    must(await db.from('monthly_bills').update({ amount_cents: 1 }).eq('month', '2026-12'))
    must(await db.from('person_invoices').update({ status: 'paid' }).eq('month', '2026-12'))
    await page.reload()
    await expect(page.getByRole('region', { name: 'Mensal' })).toContainText('2.000,00')
    await expect(page.getByRole('region', { name: 'Faturas e fixos' })).toContainText('500,00')
    await expect(people.getByRole('button', { name: 'Bia' })).toHaveCount(0)
  })

  test('deletes a month created by mistake', async ({ page }) => {
    must(await db.rpc('create_next_month', { p_expected: '2027-01' }))
    await page.reload()
    await expect(page.getByRole('button', { name: 'Apagar mês' })).toHaveCount(0)
    await page.goto('/months/2027-01')
    await page.getByRole('button', { name: 'Apagar mês' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Apagar janeiro' }).click()
    await expect(page).toHaveURL(/\/months\/2026-12$/)
    expect(must(await db.from('months').select())).toHaveLength(1)
  })

  test('closes a month only after every person has a status, and reopens it', async ({ page }) => {
    await page.getByRole('button', { name: 'Fechar mês' }).click()
    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'Defina a situação de todas as pessoas antes de fechar o mês.',
    )

    must(
      await db.from('person_invoices').insert([
        { person_id: scenario.anaId, month: '2026-12', status: 'paid' },
        { person_id: scenario.biaId, month: '2026-12', status: 'unpaid' },
      ]),
    )
    await page.reload()
    await page.getByRole('button', { name: 'Fechar mês' }).click()
    await expect(page.getByRole('link', { name: 'Dezembro 2026 (fechado)' })).toBeVisible()

    const main = page.getByRole('main')
    await main.getByRole('button', { name: 'Ana' }).click()
    await expect(main.getByRole('button', { name: /Editar|Adicionar|Novo/ })).toHaveCount(0)
    await expect(main.getByRole('combobox')).toHaveCount(0)
    await expect(main.getByRole('checkbox')).toHaveCount(0)

    await page.getByRole('button', { name: 'Reabrir mês' }).click()
    await expect(main.getByRole('button', { name: 'Novo recebimento' })).toBeVisible()
  })
})
