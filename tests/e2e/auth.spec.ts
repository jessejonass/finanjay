import { expect, test } from '@playwright/test'

test.use({ storageState: { cookies: [], origins: [] } })

test('sends visitors to the login page', async ({ page }) => {
  for (const path of ['/', '/months/2026-12', '/notes', '/settings']) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/login$/)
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

test('keeps search engines out', async ({ request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /')
})
