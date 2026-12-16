import { expect, test as setup } from '@playwright/test'
import { AUTH_FILE } from '../../playwright.config'

setup('signs in', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill(process.env.E2E_EMAIL!)
  await page.getByLabel('Senha').fill(process.env.E2E_PASSWORD!)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('button', { name: 'Sair' })).toBeVisible()
  await page.context().storageState({ path: AUTH_FILE })
})
