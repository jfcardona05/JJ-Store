import assert from 'node:assert/strict'
import test from 'node:test'
import { changeProduct, publicProduct, saveProduct } from '../src/inventory.ts'

const photo = 'https://example.invalid/unidad.jpg'
const allowed = (value: string) => value === photo
const fields = { reference: 'JJ-1', name: 'Equipo', brand: 'Apple', model: '13', category: 'celulares', condition: 'nuevo', color: 'Azul', quantity: 3, photos: [] }
const soldFields = { ...fields, condition: 'grado-a', quantity: 1, photos: [{ src: photo }], storage: '128 GB', battery: 88, notes: 'Marco en buen estado.' }
const save = (input = fields) => saveProduct(input, undefined, ['celulares', 'audio'], allowed)

test('cada teléfono usado exige una unidad, foto validada, batería, capacidad y observaciones', () => {
  for (const data of [
    { quantity: 2 }, { quantity: 0 }, { photos: [] }, { photos: [{ src: '/media/demo.webp' }] },
    { battery: -1 }, { battery: undefined }, { storage: '' }, { notes: '' }, { category: 'audio' },
  ]) {
    assert.throws(() => saveProduct({ ...soldFields, ...data }, undefined, ['celulares', 'audio'], allowed))
  }
  const used = saveProduct(soldFields, undefined, ['celulares'], allowed)
  const sold = changeProduct(changeProduct(used, 'publish', undefined), 'sell', 1)
  assert.equal(sold.visibility, 'oculto')
  assert.equal(sold.availability, 'vendido')
  assert.throws(() => saveProduct(soldFields, sold, ['celulares'], allowed), /otra referencia/)
})

test('las ventas libres no consumen reservas y la operación reservada descuenta ambas cantidades', () => {
  const product = changeProduct(save(), 'publish', undefined)
  const reserved = changeProduct(product, 'reserve', 2)
  assert.equal(reserved.availability, 'ultimas')
  assert.throws(() => changeProduct(reserved, 'sell', 2))
  assert.throws(() => changeProduct(reserved, 'archive', undefined))
  assert.throws(() => saveProduct({ ...fields, quantity: 1 }, reserved, ['celulares'], allowed))
  const sold = changeProduct(reserved, 'sell-reserved', 2)
  assert.equal(sold.quantity, 1)
  assert.equal(sold.reserved, 0)
  assert.equal(sold.visibility, 'publicado')
  assert.equal(sold.version, 4)
})

test('permite cancelar reservas, archivar y restaurar como oculto', () => {
  const reserved = changeProduct(save(), 'reserve', 3)
  assert.equal(reserved.availability, 'reservado')
  const released = changeProduct(reserved, 'release', 3)
  assert.equal(released.availability, 'disponible')
  const archived = changeProduct(released, 'archive', undefined)
  assert.throws(() => changeProduct(archived, 'publish', undefined))
  assert.equal(changeProduct(archived, 'hide', undefined).visibility, 'oculto')
})

test('publicación de productos sin existencias y DTO sin metadatos internos', () => {
  const empty = save({ ...fields, quantity: 0 })
  assert.throws(() => changeProduct(empty, 'publish', undefined))
  const order = saveProduct({ ...fields, quantity: 0, zeroStatus: 'pedido' }, undefined, ['celulares'], allowed)
  assert.equal(changeProduct(order, 'publish', undefined).visibility, 'publicado')
  const dto = publicProduct(order)
  for (const key of ['reference', 'quantity', 'reserved', 'visibility', 'version', 'updatedAt']) assert.equal(Object.hasOwn(dto, key), false)
})
