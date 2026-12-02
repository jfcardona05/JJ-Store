import { expect, test } from '@playwright/test'
import { changeProduct, saveProduct } from '../src/inventory'
import type { InventoryItem, Action } from '../src/inventory'

test('un visitante no ve controles de inventario', async ({ page }) => {
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: 'Acceso de propietarios' })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveText('El acceso de propietarios todavía no está configurado.')
  await expect(page.getByRole('button', { name: 'Agregar producto' })).toHaveCount(0)
})

test('crea, edita, publica, reserva, vende y archiva desde el panel', async ({ page }, info) => {
  test.skip(!['escritorio', 'iPhone', 'Android'].includes(info.project.name))
  let stock: InventoryItem[] = []
  let authorized = false
  await page.route('**/api/auth/logout', async route => {
    authorized = false
    await route.fulfill({ status: 204 })
  })
  await page.route('**/api/inventory', async route => {
    if (!authorized) return route.fulfill({ status: 401, json: { error: 'Inicia sesión con una cuenta autorizada.' } })
    if (route.request().method() === 'GET') return route.fulfill({ json: { items: stock, photoEnabled: true } })
    const command = route.request().postDataJSON() as { id?: string; action: Action; product?: unknown; amount?: number }
    const current = stock.find(item => item.id === command.id)
    const next = command.action === 'save'
      ? saveProduct(command.product, current, ['celulares'], () => false)
      : changeProduct(current!, command.action, command.amount)
    stock = [next]
    return route.fulfill({ json: { items: stock } })
  })
  await page.goto('/admin')
  await expect(page.getByRole('link', { name: 'Continuar con Google' })).toHaveAttribute('href', '/api/auth/login')
  authorized = true
  await page.reload()
  await page.getByRole('button', { name: 'Agregar producto' }).click()
  await page.getByLabel('Referencia interna').fill('PRUEBA-01')
  await page.getByLabel('Nombre público').fill('Equipo de prueba')
  await page.getByLabel('Marca', { exact: true }).fill('Marca')
  await page.getByLabel('Modelo', { exact: true }).fill('Modelo')
  await page.getByLabel('Color', { exact: true }).fill('Negro')
  await page.getByLabel('Unidades', { exact: true }).fill('3')
  await page.getByRole('button', { name: 'Guardar producto' }).click()
  const product = page.getByRole('article').filter({ hasText: 'PRUEBA-01' })
  await expect(product).toContainText('Oculto')
  await product.getByRole('button', { name: 'Editar' }).click()
  await page.getByLabel('Nombre público').fill('Equipo actualizado')
  await page.getByRole('button', { name: 'Guardar producto' }).click()
  await expect(product).toContainText('Equipo actualizado')
  await product.getByRole('button', { name: 'Publicar' }).click()
  await expect(product).toContainText('Publicado')
  await product.getByRole('button', { name: 'Reservar', exact: true }).click()
  await product.getByLabel(/Reservar · unidades/).fill('2')
  await product.getByRole('button', { name: 'Confirmar', exact: true }).click()
  await expect(product.getByText('Últimas unidades · Publicado')).toBeVisible()
  await product.getByRole('button', { name: 'Vender reserva' }).click()
  await product.getByLabel(/venta reservada · unidades/).fill('2')
  await product.getByRole('button', { name: 'Confirmar', exact: true }).click()
  await expect(product.getByRole('button', { name: 'Archivar' })).toBeEnabled()
  await product.getByRole('button', { name: 'Ocultar' }).click()
  await expect(product).toContainText('Oculto')
  await product.getByRole('button', { name: 'Archivar' }).click()
  await product.getByRole('button', { name: 'Confirmar archivo' }).click()
  await expect(product).toHaveCount(0)
  await page.getByRole('button', { name: 'Ver archivo' }).click()
  await expect(product).toContainText('Archivado')
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  expect(fits).toBeTruthy()
  await page.getByRole('button', { name: 'Salir' }).click()
  await expect(page.getByRole('link', { name: 'Continuar con Google' })).toBeVisible()
})
