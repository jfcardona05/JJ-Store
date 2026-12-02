import type { Availability, InventoryProduct, Product } from './catalog.ts'
import { conditions } from './catalog.ts'

export interface InventoryItem extends InventoryProduct {
  reserved: number
  version: number
}

export type Action = 'save' | 'publish' | 'hide' | 'archive' | 'reserve' | 'release' | 'sell' | 'sell-reserved'

export class InventoryError extends Error {
  readonly status: number

  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new InventoryError('Formulario inválido.')
  return value as Record<string, unknown>
}

function field(value: unknown, label: string, max = 120, required = true) {
  if (typeof value !== 'string' && (required || value !== undefined)) throw new InventoryError(`Revisa el campo ${label}.`)
  const text = typeof value === 'string' ? value.trim() : ''
  if ((required && !text) || text.length > max) throw new InventoryError(`Revisa el campo ${label}.`)
  return text
}

function integer(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new InventoryError(`${label} debe ser un entero entre ${min} y ${max}.`)
  }
  return value
}

export function stockStatus(quantity: number, reserved: number, zero: 'agotado' | 'vendido' = 'agotado'): Availability {
  if (!quantity) return zero
  if (reserved === quantity) return 'reservado'
  return quantity - reserved === 1 ? 'ultimas' : 'disponible'
}

export function saveProduct(input: unknown, previous: InventoryItem | undefined, categories: string[], photoAllowed: (src: string) => boolean): InventoryItem {
  const data = object(input)
  const condition = field(data.condition, 'condición') as Product['condition']
  if (!Object.hasOwn(conditions, condition)) throw new InventoryError('Condición inválida.')
  const used = condition !== 'nuevo'
  const category = field(data.category, 'categoría')
  if (!categories.includes(category) || (used && category !== 'celulares')) throw new InventoryError('La categoría no admite esta condición.')
  if (previous && (previous.condition !== 'nuevo') !== used) throw new InventoryError('Crea otra referencia para cambiar entre nuevo y usado.')
  if (previous?.availability === 'vendido' && used && data.quantity !== 0) throw new InventoryError('Registra otra referencia para una nueva unidad.')
  const reserved = previous?.reserved ?? 0
  const quantity = integer(data.quantity, 'Cantidad', reserved, used ? 1 : 10000)
  if (used && quantity !== (previous?.quantity ?? 1)) throw new InventoryError('Cada celular usado se gestiona como una unidad. Usa las acciones de inventario para cambiar su estado.')
  if (!Array.isArray(data.photos) || data.photos.length > 6 || (used && !data.photos.length)) throw new InventoryError('Adjunta hasta seis fotos. Una foto de la unidad es obligatoria para celulares usados.')
  const photos = data.photos.map(entry => {
    const src = field(object(entry).src, 'foto', 400)
    if (!photoAllowed(src)) throw new InventoryError('Sube las fotos desde el panel.')
    return { src, alt: field(object(entry).alt, 'descripción de foto', 140, false) }
  })
  const specs: Record<string, string> = {}
  const fields = Object.entries(object(data.specs ?? {}))
  if (fields.length > 15) throw new InventoryError('Se permiten hasta 15 especificaciones.')
  for (const [key, value] of fields) {
    Object.defineProperty(specs, field(key, 'especificación', 60), { value: field(value, 'valor', 150), enumerable: true, configurable: true })
  }
  const now = new Date().toISOString()
  return {
    id: previous?.id ?? crypto.randomUUID(),
    reference: field(data.reference, 'referencia', 60),
    name: field(data.name, 'nombre'), brand: field(data.brand, 'marca'), model: field(data.model, 'modelo'),
    category, condition, quantity, reserved, photos, specs,
    storage: field(data.storage, 'almacenamiento', 60, used) || undefined,
    color: field(data.color, 'color', 60),
    battery: used ? integer(data.battery, 'Batería', 0, 100) : undefined,
    notes: field(data.notes, 'estado estético', 600, used) || undefined,
    repairs: field(data.repairs, 'reparaciones', 600, false) || undefined,
    description: field(data.description, 'descripción', 1500, false),
    price: data.price === undefined ? undefined : integer(data.price, 'Precio', 1, 1000000000),
    featured: data.featured === true,
    availability: !used && !quantity && (data.zeroStatus === 'pedido' || data.zeroStatus === 'proximamente')
      ? data.zeroStatus : stockStatus(quantity, reserved, previous?.availability === 'vendido' ? 'vendido' : 'agotado'),
    visibility: previous?.visibility ?? 'oculto',
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
    version: (previous?.version ?? 0) + 1,
  }
}

export function changeProduct(product: InventoryItem, action: Exclude<Action, 'save'>, amount: unknown): InventoryItem {
  if (product.visibility === 'archivado' && action !== 'hide') throw new InventoryError('Restaura la ficha como oculta antes de modificarla.')
  const next: InventoryItem = { ...product, version: product.version + 1, updatedAt: new Date().toISOString() }
  if (action === 'publish') {
    if (!product.quantity && product.availability !== 'pedido' && product.availability !== 'proximamente') throw new InventoryError('Agrega stock antes de publicar.')
    next.visibility = 'publicado'
  } else if (action === 'hide' || action === 'archive') {
    if (action === 'archive' && product.reserved) throw new InventoryError('Resuelve las reservas antes de archivar.')
    next.visibility = action === 'hide' ? 'oculto' : 'archivado'
  } else {
    const available = product.quantity - product.reserved
    const units = integer(amount, 'Unidades', 1, action === 'release' || action === 'sell-reserved' ? product.reserved : available)
    if (action === 'reserve') next.reserved += units
    if (action === 'release' || action === 'sell-reserved') next.reserved -= units
    if (action === 'sell' || action === 'sell-reserved') next.quantity -= units
    next.availability = stockStatus(next.quantity, next.reserved, 'vendido')
    if (!next.quantity) next.visibility = 'oculto'
  }
  return next
}

export function publicProduct(item: InventoryItem): Product {
  const { id, name, brand, model, category, condition, availability, storage, color, description, specs, photos, price, battery, notes, repairs, featured, createdAt } = item
  return { id, name, brand, model, category, condition, availability, storage, color, description, specs, photos, price, battery, notes, repairs, featured, createdAt }
}
