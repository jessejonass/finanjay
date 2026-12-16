import { expect, test } from '@playwright/test'
import { must, resetAccount } from './test-data'

test.use({ storageState: { cookies: [], origins: [] } })

const NOTICE = 'Modo demonstração: nada é salvo.'

test('shows visitors the fictional account and never saves', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/months\/2026-12$/)
  for (const path of ['/months/2026-12', '/notes', '/settings']) {
    await page.goto(path)
    await expect(page.getByText('Demonstração com dados fictícios')).toBeVisible()
  }
  await page.getByRole('button', { name: 'Adicionar pessoa' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nome').fill('Visitante')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog.getByText(NOTICE)).toBeVisible()
})

test('switches to the real account on login and back on logout', async ({ page }) => {
  const db = await resetAccount()
  must(await db.from('people').insert({ name: 'Pessoa real' }))

  await page.goto('/settings')
  await expect(page.getByText('Diego')).toBeVisible()
  await page.getByRole('link', { name: 'Entrar' }).click()
  await page.getByLabel('Email').fill(process.env.E2E_EMAIL!)
  await page.getByLabel('Senha').fill(process.env.E2E_PASSWORD!)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { name: 'Comece pelo primeiro mês' })).toBeVisible()

  await page.getByRole('link', { name: 'Cadastros' }).click()
  await expect(page.getByText('Pessoa real')).toBeVisible()
  await expect(page.getByText('Diego')).toHaveCount(0)
  await expect(page.getByText('Demonstração com dados fictícios')).toHaveCount(0)

  await page.getByRole('button', { name: 'Sair' }).click()
  await page.getByRole('link', { name: 'Ver demonstração' }).click()
  await page.getByRole('link', { name: 'Cadastros' }).click()
  await expect(page).toHaveURL(/\/settings$/)
  await expect(page.getByText('Diego')).toBeVisible()
  await expect(page.getByText('Pessoa real')).toHaveCount(0)
})

test('asks the owner to sign in again instead of showing fictional data', async ({ page, context }) => {
  await context.addCookies([{ name: 'member', value: '1', url: 'http://localhost:3100' }])
  for (const path of ['/', '/months/2026-12', '/settings']) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/login\?expired=1$/)
  }
})

test('explains a wrong password', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill(process.env.E2E_EMAIL!)
  await page.getByLabel('Senha').fill('wrong-password')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('Email ou senha inválidos.')).toBeVisible()
})

test('explains an expired session', async ({ page }) => {
  await page.goto('/login?expired=1')
  await expect(page.getByText('Sua sessão expirou. Entre de novo.')).toBeVisible()
})
