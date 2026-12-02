import assert from 'node:assert/strict'
import test from 'node:test'
import worker from '../server/index.ts'
import { equal, hmac, seal } from '../server/crypto.ts'
import { saveProduct } from '../src/inventory.ts'

const origin = 'https://jj-store-pruebas.example.workers.dev'
const env = {
  APP_STAGE: 'staging', ADMIN_ENABLED: 'true',
  APP_ORIGIN: origin, GOOGLE_CLIENT_ID: 'fixture', GOOGLE_CLIENT_SECRET: 'fixture',
  OWNER_EMAILS: 'uno@gmail.com,dos@gmail.com', SESSION_SECRET: 'demo-secret'.repeat(4),
  SHEETS_ENDPOINT: 'https://script.google.com/macros/s/test/exec', SHEETS_SECRET: 'sheets-demo'.repeat(4),
  CLOUDINARY_CLOUD_NAME: '', CLOUDINARY_API_KEY: '', CLOUDINARY_API_SECRET: '',
  ASSETS: { async fetch() { return new Response('SPA') } },
}
const request = (path: string, init?: RequestInit) => new Request(origin + path, init)
const session = async (email: string, expires = Date.now() + 5000) => '__Host-jj-session=' + await seal(env.SESSION_SECRET, { email, expires })
const operationId = 'abcdefab-abcd-abcd-abcd-abcdefabcdef'

test('sin credenciales la API falla cerrada y el catálogo Worker permanece vacío', async () => {
  const unconfigured = { ...env, GOOGLE_CLIENT_SECRET: '', SHEETS_SECRET: '' }
  for (const configuration of [
    unconfigured, { ...env, ADMIN_ENABLED: '' }, { ...env, APP_STAGE: undefined },
  ]) assert.equal((await worker.fetch(request('/api/auth/login'), configuration)).status, 503)
  const otherOrigin = 'https://jj-store.example.workers.dev'
  assert.equal((await worker.fetch(new Request(otherOrigin + '/api/auth/login'), { ...env, APP_ORIGIN: otherOrigin })).status, 503)
  const catalog = await (await worker.fetch(request('/api/catalog'), { ...env, APP_STAGE: undefined })).json()
  assert.deepEqual(catalog.products, [])
  assert.equal(catalog.mode, 'live')
})

test('las cookies vencidas, alteradas o de terceros y los POST cruzados quedan fuera del inventario', async () => {
  const unauthorized = [undefined, await session('otro@gmail.com'), await session('uno@gmail.com', 0), await session('uno@gmail.com') + 'x']
  for (const value of unauthorized) {
    const headers = value ? { Cookie: value } : undefined
    assert.equal((await worker.fetch(request('/api/inventory', { headers }), env)).status, 401)
  }
  const cookie = await session('dos@gmail.com')
  for (const path of ['/api/inventory', '/api/photos', '/api/auth/logout']) {
    const response = await worker.fetch(request(path, { method: 'POST', headers: { Cookie: cookie, Origin: 'https://unrelated.example' } }), env)
    assert.equal(response.status, 403)
  }
})

test('Google OAuth usa estado y PKCE y el callback rechaza perfiles no autorizados', async context => {
  const start = await worker.fetch(request('/api/auth/login'), env)
  const redirect = new URL(start.headers.get('Location')!)
  assert.equal(redirect.searchParams.get('code_challenge_method'), 'S256')
  assert.equal(redirect.searchParams.get('redirect_uri'), origin + '/api/auth/callback')
  const flow = start.headers.get('Set-Cookie')!
  assert.match(flow, /Secure; HttpOnly; SameSite=Lax/)
  const cookie = flow.split(';')[0]
  const bad = await worker.fetch(request('/api/auth/callback?code=never-used&state=incorrecto', { headers: { Cookie: cookie } }), env)
  assert.equal(bad.headers.get('Location'), '/admin?acceso=denegado')

  let verified = false
  context.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    if (url === 'https://oauth2.googleapis.com/token') {
      assert.ok((options.body as URLSearchParams).get('code_verifier'))
      return Response.json({ access_token: 'fixture' })
    }
    assert.equal(url, 'https://openidconnect.googleapis.com/v1/userinfo')
    return Response.json({ sub: 'test-user', email: 'uno@gmail.com', email_verified: verified })
  })
  const callback = () => worker.fetch(request('/api/auth/callback?code=fixture&state=' + redirect.searchParams.get('state'), { headers: { Cookie: cookie } }), env)
  assert.equal((await callback()).headers.get('Location'), '/admin?acceso=denegado')
  verified = true
  const authorized = await callback()
  assert.equal(authorized.headers.get('Location'), '/admin')
  assert.match(authorized.headers.getSetCookie()[1], /__Host-jj-session=.*Max-Age=7200/)
})

test('firma las operaciones, limita la vista pública y rechaza versiones conflictivas', async context => {
  const item = saveProduct({ reference: 'PRIVADA', name: 'Modelo', brand: 'Marca', model: 'M', color: 'Rojo', category: 'celulares', condition: 'nuevo', quantity: 3, photos: [] }, undefined, ['celulares'], () => false)
  const published = { ...item, visibility: 'publicado' }
  const hidden = { ...item, id: 'hidden', name: 'Oculto' }
  let version = 1
  context.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.equal(url, env.SHEETS_ENDPOINT)
    const envelope = JSON.parse(options.body as string)
    assert.ok(equal(envelope.signature, await hmac(env.SHEETS_SECRET, envelope.payload)))
    const operation = JSON.parse(envelope.payload)
    if (operation.kind === 'append') {
      assert.equal(operation.expected, 1)
      assert.equal(operation.actor, 'uno@gmail.com')
      assert.equal(operation.item.reserved, 1)
      version++
      return Response.json({ ok: true, items: [operation.item] })
    }
    return Response.json({ ok: true, items: [{ ...published, version }, hidden] })
  })
  const publicResponse = await worker.fetch(request('/api/catalog'), env)
  const catalog = await publicResponse.json()
  assert.equal(catalog.products.length, 1)
  assert.equal(catalog.products[0].reference, undefined)
  const cookie = await session('uno@gmail.com')
  const reserve = () => worker.fetch(request('/api/inventory', {
    method: 'POST', headers: { Origin: origin, Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'reserve', id: item.id, version: 1, amount: 1, operationId }),
  }), env)
  assert.equal((await reserve()).status, 200)
  assert.equal((await reserve()).status, 409)
})

test('Cloudinary requiere una sesión, rechaza archivos no fotográficos y firma la conversión JPEG', async context => {
  const photoEnv = { ...env, CLOUDINARY_CLOUD_NAME: 'test-cloud', CLOUDINARY_API_KEY: 'fixture-key', CLOUDINARY_API_SECRET: 'fixture-secret' }
  const upload = (body: BodyInit, cookie?: string) => worker.fetch(request('/api/photos', {
    method: 'POST', body, headers: { Origin: origin, ...(cookie && { Cookie: cookie }) },
  }), photoEnv)
  const cookie = await session('uno@gmail.com')
  assert.equal((await upload('<svg />')).status, 401)
  assert.equal((await upload('<svg />', cookie)).status, 400)

  context.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.equal(url, 'https://api.cloudinary.com/v1_1/test-cloud/image/upload')
    const form = options.body as FormData
    const id = form.get('public_id')
    assert.match(String(id), /^jj-store\/[a-f0-9-]{36}$/)
    assert.match(String(form.get('signature')), /^[a-f0-9]{64}$/)
    assert.equal(form.get('format'), 'jpg')
    return Response.json({ public_id: id, secure_url: `https://res.cloudinary.com/test-cloud/image/upload/v42/${id}.jpg` })
  })
  const response = await upload(new Uint8Array([255, 216, 255, 0]), cookie)
  assert.equal(response.status, 201)
  const photo = await response.json()
  assert.match(photo.src, /\.jpg$/)
  assert.match(photo.proof, /^[a-zA-Z0-9_-]{43}$/)
  const { authorizePhotos } = await import('../server/photos.ts')
  assert.equal((await authorizePhotos([photo], [], 'uno@gmail.com', photoEnv)).has(photo.src), true)
  assert.equal((await authorizePhotos([photo], [], 'dos@gmail.com', photoEnv)).size, 0)
  assert.equal((await authorizePhotos([{ src: photo.src }], [], 'uno@gmail.com', photoEnv)).size, 0)
  assert.equal((await authorizePhotos([{ src: photo.src }], [photo], 'dos@gmail.com', photoEnv)).has(photo.src), true)
})
