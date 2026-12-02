import type { InventoryItem } from '../src/inventory.ts'
import { InventoryError } from '../src/inventory.ts'
import { hmac } from './crypto.ts'

export interface SheetsEnv {
  SHEETS_ENDPOINT: string
  SHEETS_SECRET: string
}

export async function sheets(env: SheetsEnv, operation: { kind: 'list' } | {
  kind: 'append'; item: InventoryItem; expected: number; actor: string; action: string; operationId: string
}): Promise<InventoryItem[]> {
  const payload = JSON.stringify({ ...operation, at: Date.now() })
  const response = await fetch(env.SHEETS_ENDPOINT, {
    method: 'POST', redirect: 'manual',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({ payload, signature: await hmac(env.SHEETS_SECRET, payload) }),
  })
  let result = response
  if (response.status === 302 || response.status === 303) {
    const target = new URL(response.headers.get('Location') ?? '')
    if (target.origin !== 'https://script.googleusercontent.com') throw new InventoryError('La hoja de inventario no está disponible.', 503)
    result = await fetch(target, { redirect: 'error', signal: AbortSignal.timeout(15000) })
  }
  if (!result.ok) throw new InventoryError('La hoja de inventario no está disponible.', 503)
  const data = await result.json() as { ok?: boolean; items?: InventoryItem[]; error?: string }
  if (data.error === 'conflict') throw new InventoryError('El inventario cambió. Actualiza la lista y vuelve a abrir la ficha.', 409)
  if (data.error === 'reference') throw new InventoryError('Ya existe un producto con esa referencia.', 409)
  if (!data.ok || !Array.isArray(data.items)) throw new InventoryError('La hoja de inventario no está disponible.', 503)
  return data.items
}
