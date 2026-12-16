import { expect, test } from '@playwright/test'
import { createScenario, must, resetAccount, type Db } from './test-data'

let db: Db

test.beforeEach(async () => {
  db = await resetAccount()
})

test('offers to create the first month on an empty account', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Comece pelo primeiro mês' })).toBeVisible()
})

test('shows every total of the month and where it comes from', async ({ page }) => {
  await createScenario(db)
  await page.goto('/')
  await expect(page).toHaveURL(/\/months\/2026-12$/)

  const summary = page.getByRole('region', { name: 'Minha fatura de dezembro' })
  await expect(summary).toContainText('Faturas e fixos1.600,00')
  await expect(summary.getByRole('list', { name: 'Como a fatura se divide' }).getByRole('listitem')).toHaveText([
    'Pessoas400,00',
    'Já separado150,00',
    'Minha fatura1.050,00',
  ])

  const people = page.getByRole('region', { name: 'Pessoas' })
  await expect(people.getByText('Geladeira')).toBeHidden()
  await people.getByRole('button', { name: 'Ana' }).click()
  await expect(people.getByText('Geladeira')).toBeVisible()
  await expect(people.getByText('4/6')).toBeVisible()
  await expect(people.getByLabel('Total por cartão de Ana')).toContainText('Visa250,00')
})

test('cascades the paycheck and says in words what is missing', async ({ page }) => {
  await createScenario(db)
  await page.goto('/months/2026-12')

  const paycheck = page.getByRole('region', { name: 'Mensal' })
  const row = (name: string) => paycheck.getByRole('row').filter({ hasText: name })
  await expect(row('Minha fatura')).toContainText(/2\.000,00.*1\.050,00.*950,00/)
  await expect(row('Mercado')).toContainText(/950,00.*500,00.*450,00/)
  await expect(row('Viagem')).toContainText(/450,00.*900,00.*-450,00/)
  await expect(paycheck.getByText('Falta', { exact: true })).toBeVisible()
  await expect(paycheck.getByLabel('Total por banco em Mensal')).toContainText('Inter1.950,00')
})

test('shows the four warnings', async ({ page }) => {
  const { nuId } = await createScenario(db)
  await page.goto('/months/2026-12')
  await expect(page.getByRole('region', { name: 'Para conferir' })).toContainText(
    'A fatura de NuBank está em 100,00, mas os lançamentos das pessoas nesse cartão somam 150,00 (Bia 150,00).',
  )

  must(await db.from('monthly_bills').update({ amount_cents: null }).eq('source_id', nuId))
  must(await db.from('paycheck_items').delete().eq('kind', 'my_invoice'))
  await page.reload()
  await expect(page.getByText('Falta o valor da fatura: NuBank.')).toBeVisible()
  await expect(page.getByText('Incompleta')).toBeVisible()
  await expect(page.getByText('Minha fatura ainda não está em nenhum recebimento.')).toBeVisible()

  must(await db.rpc('create_next_month', { p_expected: '2027-01' }))
  await page.goto('/months/2027-01')
  await expect(page.getByText('Em dezembro, ainda em aberto: Ana e Bia.')).toBeVisible()
})

test('moves between months and rejects unknown ones', async ({ page }) => {
  await createScenario(db)
  must(await db.rpc('create_next_month', { p_expected: '2027-01' }))
  await page.goto('/')
  await expect(page).toHaveURL(/\/months\/2027-01$/)

  await page.getByRole('navigation', { name: 'Meses' }).getByRole('link', { name: 'Dezembro 2026' }).click()
  await expect(page).toHaveURL(/\/months\/2026-12$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Minha fatura de dezembro' })).toBeVisible()

  for (const month of ['2030-01', 'banana']) {
    await page.goto(`/months/${month}`)
    await expect(page.getByText('Este mês não existe.')).toBeVisible()
  }
})

test('fits a phone screen without horizontal scrolling', async ({ page }) => {
  await createScenario(db)
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/months/2026-12')
  await expect(page.getByRole('region', { name: 'Mensal' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})
