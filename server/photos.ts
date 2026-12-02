import { equal, hmac } from './crypto.ts'
import type { Photo } from '../src/catalog.ts'
import { InventoryError } from '../src/inventory.ts'

export interface CloudinaryEnv {
  SESSION_SECRET: string
  CLOUDINARY_CLOUD_NAME: string
  CLOUDINARY_API_KEY: string
  CLOUDINARY_API_SECRET: string
}

const maxSize = 10 * 1024 * 1024

function photoAllowed(env: CloudinaryEnv, src: string) {
  const prefix = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/upload/v`
  return src.startsWith(prefix) && /^\d+\/jj-store\/[a-f0-9-]{36}\.jpg$/.test(src.slice(prefix.length))
}

function accepted(bytes: Uint8Array) {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end))
  return (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    || (bytes[0] === 137 && ascii(1, 4) === 'PNG')
    || (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP')
    || (ascii(4, 8) === 'ftyp' && ['heic', 'heix', 'mif1', 'hevc', 'avif'].includes(ascii(8, 12)))
}

const receipt = (env: CloudinaryEnv, actor: string, src: string) =>
  hmac(env.SESSION_SECRET, JSON.stringify(['photo', actor, src]))

export async function authorizePhotos(incoming: unknown, previous: Photo[], actor: string, env: CloudinaryEnv) {
  const allowed = new Set(previous.map(photo => photo.src))
  if (!Array.isArray(incoming) || incoming.length > 6) return allowed
  for (const photo of incoming) {
    if (typeof photo?.src !== 'string' || typeof photo.proof !== 'string' || photo.proof.length !== 43) continue
    const src = photo.src.trim()
    if (src.length <= 400 && photoAllowed(env, src) && equal(photo.proof, await receipt(env, actor, src))) allowed.add(src)
  }
  return allowed
}

export async function uploadPhoto(request: Request, env: CloudinaryEnv, actor: string) {
  if (!request.body) throw new InventoryError('Selecciona una fotografía.')
  const reader = request.body.getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let size = 0
  let first = new Uint8Array(0)
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > maxSize) {
      await reader.cancel().catch(() => {})
      throw new InventoryError('La fotografía supera 10 MB.', 413)
    }
    if (first.length < 12) first = new Uint8Array([...first, ...value.slice(0, 12 - first.length)])
    chunks.push(new Uint8Array(value))
  }
  if (!accepted(first)) throw new InventoryError('Elige una foto JPEG, PNG, WebP, AVIF o HEIC.')
  const params = new URLSearchParams({
    format: 'jpg', overwrite: 'false', public_id: `jj-store/${crypto.randomUUID()}`,
    timestamp: Math.floor(Date.now() / 1000).toString(), transformation: 'c_limit,h_1600,w_1600',
  })
  params.sort()
  const signed = [...params].map(([key, value]) => `${key}=${value}`).join('&') + env.CLOUDINARY_API_SECRET
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(signed))
  const signature = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
  const form = new FormData()
  for (const [key, value] of params) form.set(key, value)
  form.set('api_key', env.CLOUDINARY_API_KEY)
  form.set('signature', signature)
  form.set('file', new Blob(chunks), 'foto')
  const response = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`, {
    method: 'POST', body: form, redirect: 'error', signal: AbortSignal.timeout(25000),
  })
  if (!response.ok) throw new InventoryError('Cloudinary no aceptó la fotografía. Prueba con un JPEG.', 502)
  const data = await response.json() as { secure_url?: string; public_id?: string }
  if (!data.secure_url || data.public_id !== params.get('public_id') || !photoAllowed(env, data.secure_url)) {
    throw new InventoryError('No se pudo validar la referencia de la foto.', 502)
  }
  return { src: data.secure_url, alt: '', proof: await receipt(env, actor, data.secure_url) }
}
