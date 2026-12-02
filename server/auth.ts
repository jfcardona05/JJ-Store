import { base64url, equal, randomToken, seal, unseal } from './crypto.ts'
import { InventoryError } from '../src/inventory.ts'

export interface AuthEnv {
  APP_ORIGIN: string
  GOOGLE_CLIENT_ID: string
  GOOGLE_CLIENT_SECRET: string
  OWNER_EMAILS: string
  SESSION_SECRET: string
}

const flowCookie = '__Host-jj-oauth'
const sessionCookie = '__Host-jj-session'
const cookies = (req: Request, key: string) => req.headers.get('Cookie')?.split(/;\s*/).find(cookie => cookie.startsWith(key + '='))?.slice(key.length + 1)
const cookie = (key: string, value: string, age: number) => `${key}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}`
const redirect = (location: string, setCookie: string[]) => {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' })
  for (const value of setCookie) headers.append('Set-Cookie', value)
  return new Response(null, { status: 303, headers })
}

export const owners = (env: AuthEnv) => [...new Set(env.OWNER_EMAILS?.split(',').map(email => email.trim().toLowerCase()).filter(email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))]
const callback = (env: AuthEnv) => `${env.APP_ORIGIN}/api/auth/callback`

export async function login(env: AuthEnv) {
  const state = randomToken()
  const verifier = randomToken()
  const query = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: callback(env), response_type: 'code',
    scope: 'openid email', prompt: 'select_account', state, code_challenge_method: 'S256',
    code_challenge: base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))),
  })
  const flow = await seal(env.SESSION_SECRET, { state, verifier, expires: Date.now() + 600000 })
  return redirect(`https://accounts.google.com/o/oauth2/v2/auth?${query}`, [cookie(flowCookie, flow, 600)])
}

export async function finishLogin(request: Request, env: AuthEnv) {
  const clear = cookie(flowCookie, '', 0)
  const fail = () => redirect('/admin?acceso=denegado', [clear])
  const query = new URL(request.url).searchParams
  const flow = await unseal<{ state: string; verifier: string; expires: number }>(env.SESSION_SECRET, cookies(request, flowCookie))
  const code = query.get('code')
  if (!flow || flow.expires <= Date.now() || !code || !equal(query.get('state') ?? '', flow.state)) return fail()
  try {
    const exchange = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
      body: new URLSearchParams({
        code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: callback(env), grant_type: 'authorization_code', code_verifier: flow.verifier,
      }),
    })
    if (!exchange.ok) return fail()
    const token = await exchange.json() as { access_token?: string }
    if (!token.access_token) return fail()
    const profile = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${token.access_token}` }, redirect: 'error', signal: AbortSignal.timeout(10000),
    })
    if (!profile.ok) return fail()
    const user = await profile.json() as { sub?: string; email?: string; email_verified?: boolean; hd?: string }
    const email = user.email?.toLowerCase()
    // Google is authoritative for Gmail and Workspace identities. External mailbox
    // verification may be historical, so consumer Google accounts with external email are excluded.
    if (!user.sub || user.email_verified !== true || !email || (!email.endsWith('@gmail.com') && !user.hd) || !owners(env).includes(email)) return fail()
    const value = await seal(env.SESSION_SECRET, { email, expires: Date.now() + 7200000 })
    return redirect('/admin', [clear, cookie(sessionCookie, value, 7200)])
  } catch { return fail() }
}

export async function identity(request: Request, env: AuthEnv) {
  const user = await unseal<{ email: string; expires: number }>(env.SESSION_SECRET, cookies(request, sessionCookie))
  if (!user || user.expires <= Date.now() || !owners(env).includes(user.email)) throw new InventoryError('Inicia sesión con una cuenta autorizada.', 401)
  return user.email
}

export function logout() {
  return new Response(null, { status: 204, headers: { 'Set-Cookie': cookie(sessionCookie, '', 0), 'Cache-Control': 'no-store' } })
}
