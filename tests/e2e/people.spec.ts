import { expect, test, type Locator, type Page } from '@playwright/test'
import { createScenario, must, resetAccount, type Db, type Scenario } from './test-data'

let db: Db
let scenario: Scenario

test.beforeEach(async ({ page }) => {
  db = await resetAccount()
  scenario = await createScenario(db)
  await page.goto('/months/2026-12')
})

const people = (page: Page) => page.getByRole('region', { name: 'Pessoas' })
const summary = (page: Page) => page.getByRole('region', { name: 'Minha fatura de dezembro' })

async function fillEntry(dialog: Locator, values: { person?: string; description: string; amount: string }) {
  if (values.person) await dialog.getByLabel('Pessoa').selectOption({ label: values.person })
  await dialog.getByLabel('Descrição').fill(values.description)
  await dialog.getByLabel('Valor', { exact: true }).fill(values.amount)
}

test('adding a person and their purchase lowers my invoice', async ({ page }) => {
  await page.goto('/settings')
  const registry = page.getByRole('region', { name: 'Pessoas' })
  await registry.getByRole('button', { name: 'Adicionar pessoa' }).click()
  await page.getByRole('dialog').getByLabel('Nome').fill('João')
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click()
  await expect(registry.getByText('João')).toBeVisible()

  await page.goto('/months/2026-12')
  await people(page).getByRole('button', { name: 'Novo lançamento' }).click()
  const dialog = page.getByRole('dialog')
  await fillEntry(dialog, { person: 'João', description: 'Celular', amount: '1.000,00' })
  await dialog.getByRole('button', { name: 'Salvar' }).dblclick()

  await expect(dialog).toBeHidden()
  await expect(people(page)).toContainText('1.400,00')
  await expect(summary(page).getByText('50,00', { exact: true })).toBeVisible()
  await people(page).getByRole('button', { name: 'João' }).click()
  await expect(people(page).getByText('Celular')).toHaveCount(1)
})

test('rejects an amount it cannot read', async ({ page }) => {
  await people(page).getByRole('button', { name: 'Novo lançamento' }).click()
  const dialog = page.getByRole('dialog')
  await fillEntry(dialog, { description: 'Teste', amount: '12,345' })
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Digite um valor como 1.234,56.')
})

test('creates installments and asks how far an edit goes', async ({ page }) => {
  await people(page).getByRole('button', { name: 'Novo lançamento' }).click()
  const dialog = page.getByRole('dialog')
  await fillEntry(dialog, { person: 'Bia', description: 'Sofá', amount: '100' })
  await dialog.getByLabel('Parcelado').check()
  await dialog.getByLabel('Parcela atual').fill('2')
  await dialog.getByLabel('Total de parcelas').fill('3')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog).toBeHidden()

  await people(page).getByRole('button', { name: 'Bia' }).click()
  await expect(people(page).getByText('2/3')).toBeVisible()

  await people(page).getByRole('button', { name: 'Editar Sofá' }).click()
  await dialog.getByLabel('Valor', { exact: true }).fill('120')
  await dialog.getByLabel('Este e os próximos').check()
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog).toBeHidden()
  const rows = must(await db.from('purchase_entries').select().eq('description', 'Sofá').order('month'))
  expect(rows.map((row) => row.amount_cents)).toEqual([120_00, 120_00])

  await people(page).getByRole('button', { name: 'Editar Passagem' }).click()
  await expect(dialog.getByLabel('Este e os próximos')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Apagar' }).click()
  await dialog.getByRole('button', { name: 'Confirmar exclusão' }).click()
  await expect(people(page).getByText('Passagem')).toHaveCount(0)
})

test('opens the editor from the name or from the pencil', async ({ page }) => {
  await people(page).getByRole('button', { name: 'Ana' }).click()
  const dialog = page.getByRole('dialog')
  for (const name of ['Geladeira', 'Editar Geladeira']) {
    await people(page).getByRole('button', { name, exact: true }).click()
    await expect(dialog.getByLabel('Descrição')).toHaveValue('Geladeira')
    await expect(dialog.getByRole('button', { name: 'Apagar' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Cancelar' }).click()
  }
})

test('tracks unpaid and partial invoices', async ({ page }) => {
  await people(page).getByLabel('Situação de Ana').selectOption('Não paga')
  await expect(summary(page)).toContainText('Cobri de outras pessoas+250,00')
  await expect(summary(page)).toContainText('1.300,00')

  await people(page).getByLabel('Situação de Ana').selectOption('Parcial')
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Quanto foi pago').fill('250,00')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('O valor pago precisa ser maior que zero e menor que 250,00.')
  await dialog.getByLabel('Quanto foi pago').fill('150,00')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(summary(page)).toContainText('Cobri de outras pessoas+100,00')
  await people(page).getByRole('button', { name: 'Pagou 150,00, faltam 100,00' }).click()
  await dialog.getByLabel('Quanto foi pago').fill('200,00')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(people(page).getByRole('button', { name: 'Pagou 200,00, faltam 50,00' })).toBeVisible()

  await people(page).getByLabel('Situação de Ana').selectOption('Paga')
  await expect(summary(page)).not.toContainText('Cobri de outras pessoas')
  await expect(summary(page)).toContainText('1.050,00')
})

test('asks again about a paid invoice that grew', async ({ page }) => {
  await people(page).getByLabel('Situação de Ana').selectOption('Paga')
  await expect.poll(async () => must(await db.from('person_invoices').select()).map((row) => row.paid_cents)).toEqual([250_00])

  await people(page).getByRole('button', { name: 'Novo lançamento' }).click()
  const dialog = page.getByRole('dialog')
  await fillEntry(dialog, { person: 'Ana', description: 'Esquecido', amount: '100' })
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog).toBeHidden()
  await expect(people(page).getByLabel('Situação de Ana')).toHaveValue('open')
  await expect(people(page)).toContainText('Pagou 250,00 antes de a fatura mudar')
})

test('tells the truth when the answer of a save is lost', async ({ page }) => {
  await people(page).getByRole('button', { name: 'Novo lançamento' }).click()
  const dialog = page.getByRole('dialog')
  await fillEntry(dialog, { person: 'Bia', description: 'Sinal fraco', amount: '10' })
  await page.route('**/months/2026-12', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    await route.fetch()
    await route.abort()
  })
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Sem resposta do servidor. Confira se foi salvo antes de tentar de novo.')
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await people(page).getByRole('button', { name: 'Bia' }).click()
  await expect(people(page).getByText('Sinal fraco')).toHaveCount(1)
})

test('edits cards everywhere and keeps removed ones in old entries', async ({ page }) => {
  await page.goto('/settings')
  const cards = page.getByRole('region', { name: 'Cartões e valores fixos' })
  await cards.getByRole('button', { name: 'Editar Visa' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nome').fill('Visa Azul')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(cards.getByText('Visa Azul')).toBeVisible()

  await cards.getByRole('button', { name: 'Editar Visa Azul' }).click()
  await dialog.getByRole('button', { name: 'Remover' }).click()
  await dialog.getByRole('button', { name: 'Confirmar remoção' }).click()
  await expect(cards.getByText('Visa Azul')).toHaveCount(0)

  await page.goto('/months/2026-12')
  await people(page).getByRole('button', { name: 'Ana' }).click()
  await expect(people(page).getByText('Visa Azul').first()).toBeVisible()
  await people(page).getByRole('button', { name: 'Novo lançamento' }).click()
  await expect(dialog.getByLabel('Cartão ou origem').getByRole('option', { name: 'Visa Azul' })).toHaveCount(0)
})

test('refuses to remove someone who still owes', async ({ page }) => {
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Editar Ana' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Remover' }).click()
  await dialog.getByRole('button', { name: 'Confirmar remoção' }).click()
  await expect(dialog.getByRole('alert')).toHaveText(
    'Esta pessoa ainda tem valor em aberto, parcelas futuras ou lançamento que se repete.',
  )
})

test('shows the history and the next installments of a person', async ({ page }) => {
  must(await db.from('person_invoices').insert({ person_id: scenario.anaId, month: '2026-12', status: 'unpaid' }))
  must(await db.rpc('create_next_month', { p_expected: '2027-01' }))
  await page.goto('/months/2027-01')
  await people(page).getByRole('button', { name: 'Ana' }).click()
  await expect(people(page)).toContainText('Ficou de dezembro250,00')
  await people(page).getByRole('link', { name: 'Ver histórico' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Ana' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Próximas parcelas' })).toContainText('Geladeira')
  await expect(page.getByRole('region', { name: 'Próximas parcelas' })).toContainText('6/6')
  const history = page.getByRole('region', { name: 'Histórico' })
  await expect(history.getByRole('row').filter({ hasText: 'Dezembro 2026' })).toContainText('Não paga')
  await expect(history.getByRole('row').filter({ hasText: 'Janeiro 2027' })).toContainText('500,00')
})

test('sends me to the login when the session expired while saving', async ({ page, context }) => {
  await people(page).getByRole('button', { name: 'Novo lançamento' }).click()
  const dialog = page.getByRole('dialog')
  await fillEntry(dialog, { description: 'Perdido', amount: '10' })
  await context.clearCookies({ name: /^sb-/ })
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Sua sessão expirou. Entre de novo.')).toBeVisible()
  expect(must(await db.from('purchase_entries').select().eq('description', 'Perdido'))).toEqual([])
})
