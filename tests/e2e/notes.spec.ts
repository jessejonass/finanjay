import { expect, test } from '@playwright/test'
import { createScenario, resetAccount } from './test-data'

test('keeps tables with their own total, outside every calculation', async ({ page }) => {
  await createScenario(await resetAccount())
  await page.goto('/notes')
  const dialog = page.getByRole('dialog')
  await page.getByRole('button', { name: 'Nova tabela' }).click()
  await dialog.getByLabel('Título').fill('Divisão da viagem')
  await dialog.getByRole('button', { name: 'Salvar' }).click()

  const table = page.getByRole('region', { name: 'Divisão da viagem' })
  for (const [description, amount] of [['Quinzenal', '500,00'], ['Mensal', '1.000,00']]) {
    await table.getByRole('button', { name: 'Adicionar linha' }).click()
    await dialog.getByLabel('Descrição').fill(description)
    await dialog.getByLabel('Valor', { exact: true }).fill(amount)
    await dialog.getByRole('button', { name: 'Salvar' }).click()
    await expect(table.getByText(description)).toBeVisible()
  }
  await expect(table).toContainText('1.500,00')

  await table.getByRole('button', { name: 'Quinzenal', exact: true }).click()
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await table.getByRole('button', { name: 'Editar Quinzenal' }).click()
  await dialog.getByLabel('Valor', { exact: true }).fill('600')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(table).toContainText('1.600,00')

  await page.goto('/months/2026-12')
  await expect(page.getByRole('region', { name: 'Minha fatura de dezembro' })).toContainText('1.050,00')

  await page.goto('/notes')
  await page.getByRole('button', { name: 'Editar Divisão da viagem' }).click()
  await dialog.getByRole('button', { name: 'Apagar' }).click()
  await dialog.getByRole('button', { name: 'Confirmar exclusão' }).click()
  await expect(table).toHaveCount(0)
})
