import { expect, test, type Page } from '@playwright/test'
import { createScenario, must, resetAccount, type Db, type Scenario } from './test-data'

let db: Db
let scenario: Scenario

test.beforeEach(async ({ page }) => {
  db = await resetAccount()
  scenario = await createScenario(db)
  await page.goto('/months/2026-12')
})

const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const summary = (page: Page) => region(page, 'Minha fatura de dezembro')
const row = (page: Page, name: string) => region(page, 'Mensal').getByRole('row').filter({ hasText: name })

test('adds, moves and removes items, recalculating every row', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  await region(page, 'Mensal').getByRole('button', { name: 'Adicionar item' }).click()
  await dialog.getByLabel('Descrição').fill('Lazer')
  await dialog.getByLabel('Valor', { exact: true }).fill('100')
  await dialog.getByLabel('Banco').selectOption('C6')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog).toBeHidden()
  await expect(row(page, 'Lazer')).toContainText(/-450,00.*100,00.*-550,00/)

  await page.getByRole('button', { name: 'Editar Lazer' }).click()
  await dialog.getByRole('button', { name: 'Subir' }).click()
  await expect(row(page, 'Lazer')).toContainText(/450,00.*100,00.*350,00/)
  await dialog.getByRole('button', { name: 'Subir' }).click()
  await expect(row(page, 'Lazer')).toContainText(/950,00.*100,00.*850,00/)
  await expect(row(page, 'Viagem')).toContainText(/350,00.*900,00.*-550,00/)

  await dialog.getByRole('button', { name: 'Apagar' }).click()
  await dialog.getByRole('button', { name: 'Confirmar exclusão' }).click()
  await expect(dialog).toBeHidden()
  await expect(row(page, 'Viagem')).toContainText(/450,00.*900,00.*-450,00/)
})

test('moves part of an item to the invoice, never more than its value', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  await page.getByRole('button', { name: 'Editar Viagem' }).click()
  await dialog.getByLabel('Quanto abate da fatura').fill('900,01')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('O abate não pode ser maior que o valor do item.')

  await dialog.getByLabel('Quanto abate da fatura').fill('84')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog).toBeHidden()
  await expect(region(page, 'Já separado')).toContainText('234,00')
  await expect(summary(page)).toContainText('966,00')
})

test('marks items as paid', async ({ page }) => {
  await row(page, 'Mercado').getByRole('checkbox').check()
  await expect(region(page, 'Mensal')).toContainText('1 de 3 pagos')
  await page.reload()
  await expect(row(page, 'Mercado').getByRole('checkbox')).toBeChecked()
})

test('creates, edits and deletes other paychecks', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  await page.getByRole('button', { name: 'Novo recebimento' }).click()
  await dialog.getByLabel('Nome').fill('13º')
  await dialog.getByLabel('Valor recebido').fill('3.000,00')
  await dialog.getByLabel('Repetir todo mês').uncheck()
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(region(page, '13º')).toContainText('3.000,00')
  expect(must(await db.from('paychecks').select().eq('name', '13º').single()).repeats_monthly).toBe(false)

  await region(page, '13º').getByRole('button', { name: 'Adicionar item' }).click()
  await expect(dialog.getByLabel('Minha fatura')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Cancelar' }).click()

  await page.getByRole('button', { name: 'Editar 13º' }).click()
  await dialog.getByRole('button', { name: 'Apagar' }).click()
  await dialog.getByRole('button', { name: 'Confirmar exclusão' }).click()
  await expect(region(page, '13º')).toHaveCount(0)
})

test('adds my invoice once, without a typed amount', async ({ page }) => {
  must(await db.from('paycheck_items').delete().eq('kind', 'my_invoice'))
  await page.reload()
  const dialog = page.getByRole('dialog')
  await region(page, 'Mensal').getByRole('button', { name: 'Adicionar item' }).click()
  await dialog.getByLabel('Minha fatura').check()
  await expect(dialog.getByLabel('Valor', { exact: true })).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog).toBeHidden()
  await expect(row(page, 'Minha fatura')).toContainText('1.050,00')
  await expect(page.getByText('Minha fatura ainda não está em nenhum recebimento.')).toHaveCount(0)
})

test('fills a missing bill', async ({ page }) => {
  must(await db.from('monthly_bills').update({ amount_cents: null }).eq('source_id', scenario.nuId))
  await page.reload()
  await expect(page.getByText('Incompleta')).toBeVisible()
  await page.getByRole('button', { name: 'Editar fatura de NuBank' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Valor da fatura').fill('200')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Incompleta')).toHaveCount(0)
  await expect(summary(page)).toContainText('1.150,00')
})

test('adds the bill of a card created after the next month', async ({ page }) => {
  must(await db.rpc('create_next_month', { p_expected: '2027-01' }))
  must(await db.rpc('create_bill_source', { p_name: 'Renner', p_kind: 'card', p_color: '#215a6c' }))
  await page.reload()
  const bills = region(page, 'Faturas e fixos')
  await expect(bills.getByText('Renner')).toHaveCount(0)
  await bills.getByRole('button', { name: 'Adicionar fatura' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Cartão ou valor fixo').selectOption('Renner')
  await dialog.getByLabel('Valor da fatura').fill('80')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(bills).toContainText('1.680,00')
  await expect(bills.getByRole('button', { name: 'Adicionar fatura' })).toHaveCount(0)
})

test('adds and deletes a standalone reserved amount', async ({ page }) => {
  const reserved = region(page, 'Já separado')
  const dialog = page.getByRole('dialog')
  await reserved.getByRole('button', { name: 'Adicionar valor avulso' }).click()
  await dialog.getByLabel('Descrição').fill('Ajuda')
  await dialog.getByLabel('Valor', { exact: true }).fill('50')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(reserved).toContainText('200,00')

  await reserved.getByRole('button', { name: 'Editar Ajuda' }).click()
  await dialog.getByRole('button', { name: 'Apagar' }).click()
  await dialog.getByRole('button', { name: 'Confirmar exclusão' }).click()
  await expect(reserved.getByText('Ajuda')).toHaveCount(0)
  await expect(summary(page)).toContainText('1.050,00')
})

test('opens every editor from its text or from the pencil', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  const editors = [
    { section: 'Mensal', names: ['Viagem', 'Editar Viagem'], title: 'Editar item' },
    { section: 'Mensal', names: ['Minha fatura', 'Editar Minha fatura'], title: 'Editar item' },
    { section: 'Mensal', names: ['Editar Mensal'], title: 'Editar Mensal' },
    { section: 'Já separado', names: ['Adiantado', 'Editar Adiantado'], title: 'Editar valor avulso' },
    { section: 'Faturas e fixos', names: ['Fatura de Visa: 1.000,00', 'Editar fatura de Visa'], title: 'Fatura de Visa' },
  ]
  for (const { section, names, title } of editors) {
    for (const name of names) {
      await region(page, section).getByRole('button', { name, exact: true }).click()
      await expect(dialog.getByRole('heading', { name: title })).toBeVisible()
      await dialog.getByRole('button', { name: 'Cancelar' }).click()
    }
  }

  must(await db.from('months').update({ is_closed: true }).eq('month', '2026-12'))
  await page.reload()
  await expect(page.getByRole('button', { name: 'Reabrir mês' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Editar/ })).toHaveCount(0)
})
