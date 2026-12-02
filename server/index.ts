import { categories } from '../src/categories.ts'
import { changeProduct, InventoryError, publicProduct, saveProduct } from '../src/inventory.ts'
import type { Action } from '../src/inventory.ts'
import { finishLogin, identity, login, logout, owners } from './auth.ts'
import type { AuthEnv } from './auth.ts'
import { authorizePhotos, uploadPhoto } from './photos.ts'
import type { CloudinaryEnv } from './photos.ts'
import { sheets } from './sheets.ts'
import type { SheetsEnv } from './sheets.ts'

interface Env extends AuthEnv, SheetsEnv, CloudinaryEnv {
  APP_STAGE?: string
  ADMIN_ENABLED?: string
  ASSETS: { fetch(request: Request): Promise<Response> }
}

const actions: Action[] = ['save', 'publish', 'hide', 'archive', 'reserve', 'release', 'sell', 'sell-reserved']
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
const json = (body: unknown, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
})
const sheetsReady = (env: Env) => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(env.SHEETS_ENDPOINT)
  && env.SHEETS_SECRET?.length >= 32
const stagingOrigin = (env: Env, url: URL) => env.APP_STAGE === 'staging'
  && /^jj-store-pruebas\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname)
  && url.protocol === 'https:' && url.origin === env.APP_ORIGIN
const authReady = (env: Env, url: URL) => stagingOrigin(env, url) && env.ADMIN_ENABLED === 'true'
  && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.SESSION_SECRET?.length >= 32 && owners(env).length === 2
const photoReady = (env: Env) => /^[a-z0-9_-]+$/.test(env.CLOUDINARY_CLOUD_NAME) && !!env.CLOUDINARY_API_KEY && !!env.CLOUDINARY_API_SECRET

async function mutate(request: Request, env: Env, actor: string) {
  if (!request.headers.get('Content-Type')?.startsWith('application/json') || !request.body) throw new InventoryError('Formulario inválido.')
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let raw = ''
  let bytes = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    bytes += value.length
    if (bytes > 18000) {
      await reader.cancel().catch(() => {})
      throw new InventoryError('El formulario supera el tamaño permitido.', 413)
    }
    raw += decoder.decode(value, { stream: true })
  }
  let input
  try { input = JSON.parse(raw + decoder.decode()) } catch { throw new InventoryError('Formulario inválido.') }
  if (!input || !actions.includes(input.action) || typeof input.operationId !== 'string' || !uuid.test(input.operationId)) {
    throw new InventoryError('Operación inválida.')
  }
  const action = input.action as Action
  const list = await sheets(env, { kind: 'list' })
  const current = input.id ? list.find(item => item.id === input.id) : undefined
  if (input.id && !current) throw new InventoryError('La ficha ya no existe.', 404)
  if (input.version !== (current?.version ?? 0)) throw new InventoryError('La ficha cambió. Actualiza el inventario.', 409)
  if (!current && action !== 'save') throw new InventoryError('Selecciona una ficha.', 404)
  if (current?.visibility === 'archivado' && action === 'save') throw new InventoryError('Restaura la ficha antes de editarla.')
  const allowedPhotos = action === 'save'
    ? await authorizePhotos(input.product?.photos, current?.photos ?? [], actor, env)
    : new Set<string>()
  const item = action === 'save'
    ? saveProduct(input.product, current, categories.map(category => category.id), src => allowedPhotos.has(src))
    : changeProduct(current!, action, input.amount)
  return sheets(env, { kind: 'append', item, expected: current?.version ?? 0, actor, action, operationId: input.operationId })
}

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url)
    const path = url.pathname
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request)
    try {
      const { method } = request
      if (path === '/api/catalog' && method === 'GET') {
        const items = stagingOrigin(env, url) && sheetsReady(env) ? await sheets(env, { kind: 'list' }) : []
        return json({ mode: 'live', categories, products: items.filter(item => item.visibility === 'publicado').map(publicProduct) })
      }
      const ready = Boolean(authReady(env, url))
      if (!ready) throw new InventoryError('El acceso de propietarios todavía no está configurado.', 503)
      if (method !== 'GET' && request.headers.get('Origin') !== env.APP_ORIGIN) throw new InventoryError('Origen no autorizado.', 403)
      if (path === '/api/auth/login' && method === 'GET') return await login(env)
      if (path === '/api/auth/callback' && method === 'GET') return await finishLogin(request, env)
      const actor = await identity(request, env)
      if (path === '/api/auth/logout' && method === 'POST') return logout()
      if (!sheetsReady(env)) throw new InventoryError('La hoja de inventario todavía no está configurada.', 503)
      if (path === '/api/inventory' && method === 'GET') return json({ items: await sheets(env, { kind: 'list' }), photoEnabled: photoReady(env) })
      if (path === '/api/inventory' && method === 'POST') return json({ items: await mutate(request, env, actor) })
      if (path === '/api/photos' && method === 'POST') {
        if (!photoReady(env)) throw new InventoryError('La carga de fotos todavía no está configurada.', 503)
        return json(await uploadPhoto(request, env, actor), 201)
      }
      return json({ error: 'Ruta no encontrada.' }, 404)
    } catch (error) {
      if (error instanceof InventoryError) return json({ error: error.message }, error.status)
      return json({ error: 'No se pudo completar la solicitud. Actualiza el inventario antes de repetir una operación.' }, 503)
    }
  },
}
