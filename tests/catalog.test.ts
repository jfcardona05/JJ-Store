import assert from 'node:assert/strict'
import test from 'node:test'
import { filterProducts } from '../src/catalog.ts'
import type { CatalogFilters, Product } from '../src/catalog.ts'

const basic: CatalogFilters = { q: '', category: '', condition: '', availability: '', storage: '', max: '', sort: '' }
const used: Product = {
  id: '1', name: 'Teléfono demo', brand: 'Marca', model: 'P15', category: 'celulares',
  color: 'Negro', condition: 'grado-a-plus', storage: '128 GB', price: 2400,
  availability: 'ultimas', createdAt: '2026-01-01', description: '', specs: {}, photos: [],
}
const order: Product = { ...used, id: '2', condition: 'nuevo', availability: 'pedido', price: undefined }
const products = [order, used]

test('combina términos por nombre, marca y modelo con filtros de inventario', () => {
  assert.deepEqual(filterProducts(products, { ...basic, q: 'telefono p15 MARCA', condition: 'usado', availability: 'stock', storage: '128 GB' }), [used])
})

test('un tope de precio excluye cotizaciones y permite un importe igual al tope', () => {
  assert.deepEqual(filterProducts(products, { ...basic, max: '2400' }), [used])
  assert.deepEqual(filterProducts(products, { ...basic, max: '2399' }), [])
})

test('ordena cotizaciones al final sin mutar el inventario de entrada', () => {
  for (const sort of ['precio-asc', 'precio-desc']) {
    assert.deepEqual(filterProducts(products, { ...basic, sort }), [used, order])
  }
  assert.deepEqual(products, [order, used])
})
