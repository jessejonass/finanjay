import { expect, test, type Page } from '@playwright/test'
import { createScenario, resetAccount } from './test-data'

const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor)

const LIGHT = 'rgb(242, 244, 249)'
const DARK = 'rgb(29, 33, 48)'

test('switches between light and dark, and remembers the choice', async ({ page }) => {
  await createScenario(await resetAccount())
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/months/2026-12')
  expect(await background(page)).toBe(LIGHT)

  await page.getByRole('button', { name: 'Usar tema escuro' }).click()
  expect(await background(page)).toBe(DARK)
  await page.reload()
  expect(await background(page)).toBe(DARK)

  await page.getByRole('button', { name: 'Usar tema claro' }).click()
  expect(await background(page)).toBe(LIGHT)
})

test('follows the device until a theme is chosen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/settings')
  expect(await background(page)).toBe(DARK)
  await page.getByRole('button', { name: 'Usar tema claro' }).click()
  await page.reload()
  expect(await background(page)).toBe(LIGHT)
})

test('serves the icon to visitors who are not signed in', async ({ playwright }) => {
  const visitor = await playwright.request.newContext({ baseURL: 'http://localhost:3100' })
  const login = await (await visitor.get('/login')).text()
  const icon = /<link rel="icon" href="([^"]+)"/.exec(login)?.[1]
  expect(icon).toContain('icon.svg')
  const response = await visitor.get(icon!)
  expect(response.headers()['content-type']).toContain('image/svg+xml')
  await visitor.dispose()
})
