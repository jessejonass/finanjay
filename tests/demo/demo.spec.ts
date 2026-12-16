import { expect, test } from '@playwright/test'

const NOTICE = 'Modo demonstração: nada é salvo.'

test('opens the latest month without a login', async ({ page }) => {
  for (const path of ['/', '/login']) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/months\/2026-12$/)
  }
  await expect(page.getByText('Demonstração com dados fictícios')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver código' })).toHaveAttribute('href', 'https://github.com/jessejonass/finanjay')
  await expect(page.getByRole('button', { name: 'Sair' })).toHaveCount(0)
})

test('opens every page', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Novembro' }).click()
  await expect(page).toHaveURL(/\/months\/2026-11$/)
  await expect(page.getByRole('button', { name: 'Reabrir mês' })).toBeVisible()

  await page.getByRole('link', { name: 'Anotações' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Anotações' })).toBeVisible()
  await page.getByRole('link', { name: 'Cadastros' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Cadastros' })).toBeVisible()

  await page.goto('/months/2020-01')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('não')
})

test('lets the visitor fill a form, then says that nothing is saved', async ({ page }) => {
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Adicionar pessoa' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nome').fill('Visitante')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog.getByText(NOTICE)).toBeVisible()

  await page.reload()
  await expect(page.getByText('Visitante')).toHaveCount(0)
})

test('answers the buttons that save without a form', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Fechar mês' }).click()
  await expect(page.getByText(NOTICE)).toBeVisible()

  await page.reload()
  const checkbox = page.getByRole('checkbox').first()
  const wasChecked = await checkbox.isChecked()
  await checkbox.click()
  await expect(page.getByText(NOTICE)).toBeVisible()
  expect(await checkbox.isChecked()).toBe(wasChecked)
})

test('can be found and previewed when shared', async ({ page, request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain('Allow: /')
  await page.goto('/')
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
  await expect(page.locator('meta[property="og:title"]')).toHaveCount(1)
})
