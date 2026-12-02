const encoder = new TextEncoder()

export function randomToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('')
}

export function base64url(bytes: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export async function hmac(secret: string, value: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return base64url(await crypto.subtle.sign('HMAC', key, encoder.encode(value)))
}

export function equal(left: string, right: string) {
  let mismatch = left.length ^ right.length
  for (let index = 0; index < right.length; index++) mismatch |= (left.charCodeAt(index) || 0) ^ right.charCodeAt(index)
  return mismatch === 0
}

export async function seal(secret: string, value: object) {
  const payload = base64url(encoder.encode(JSON.stringify(value)).buffer)
  return `${payload}.${await hmac(secret, payload)}`
}

export async function unseal<T>(secret: string, value?: string): Promise<T | undefined> {
  if (!value || value.length > 2600) return
  const [payload, signature, extra] = value.split('.')
  if (!payload || !signature || extra !== undefined || !equal(signature, await hmac(secret, payload))) return
  try {
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(payload.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)))) as T
  } catch { return }
}
