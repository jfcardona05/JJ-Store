import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('navega, filtra y comparte los filtros por URL', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Tecnología a otro nivel.' })).toBeVisible()
  if (info.project.use.isMobile && info.project.name !== 'tablet') {
    await page.getByRole('button', { name: 'Abrir menú' }).click()
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible()
    await page.getByRole('button', { name: 'Cerrar menú' }).click()
  }
  await page.getByRole('link', { name: 'Explorar catálogo' }).click()
  await expect(page.getByText('8 resultados')).toBeVisible()
  const filters = page.getByRole('button', { name: 'Filtros', exact: true })
  if (await filters.isVisible()) await filters.click()
  await page.getByLabel('Condición').selectOption('usado')
  await page.getByLabel('Almacenamiento').selectOption('128 GB')
  await expect(page.getByText('1 resultado', { exact: true })).toBeVisible()
  await expect(page).toHaveURL(/condition=usado.*storage=128/)
  await page.getByRole('searchbox').fill('ZZZ')
  await expect(page.getByRole('heading', { name: 'No encontramos equipos' })).toBeVisible()
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await expect(page.getByText('8 resultados')).toBeVisible()
  await page.getByRole('link', { name: 'Ver iPhone 15 Pro', exact: true }).click()
  await expect(page.getByText('94%', { exact: true })).toBeVisible()
  await expect(page.getByText('WhatsApp por confirmar')).toBeVisible()
  expect(errors).toEqual([])
})

test('carga rutas directas, galería y páginas sin desbordamiento horizontal', async ({ page }) => {
  await page.goto('/producto/playstation-5')
  const original = await page.locator('.gallery-main img').getAttribute('src')
  await page.getByRole('button', { name: 'Ver foto 2' }).click()
  await expect(page.locator('.gallery-main img')).not.toHaveAttribute('src', original!)
  for (const route of ['/', '/catalogo', '/producto/iphone-15-pro', '/admin', '/producto/desconocido']) {
    await page.goto(route)
    await expect(page.locator('main h1')).toBeVisible()
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    expect(fits).toBeTruthy()
    const broken = await page.locator('img').evaluateAll(images => images.filter(image => image instanceof HTMLImageElement && image.complete && !image.naturalWidth).length)
    expect(broken).toBe(0)
  }
  await expect(page.getByRole('heading', { name: 'Página no encontrada' })).toBeVisible()
})

test('comprueba reglas automatizadas WCAG AA en páginas públicas', async ({ page }, info) => {
  test.skip(info.project.name !== 'escritorio' && info.project.name !== 'iPhone')
  for (const route of ['/', '/catalogo', '/producto/iphone-15-pro']) {
    await page.goto(route)
    await expect(page.locator('main h1')).toBeVisible()
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(result.violations.map(item => ({ id: item.id, targets: item.nodes.map(node => node.target) }))).toEqual([])
  }
})
