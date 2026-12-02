import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/instrument-sans'
import './styles.css'
import { Store } from './store'
import { demoSource } from './demo'
import { categories } from './categories'
import type { CatalogSnapshot } from './catalog'

async function loadCatalog(): Promise<CatalogSnapshot> {
  if (/^\/admin\/?$/.test(window.location.pathname)) {
    // The authenticated inventory route remains usable when the public feed fails.
    const response = await fetch('/api/catalog', { signal: AbortSignal.timeout(3000) }).catch(() => undefined)
    if (!response?.ok) return { mode: 'live', categories, products: [] }
    if (response.headers.get('content-type')?.includes('application/json')) return response.json().catch(() => ({ mode: 'live', categories, products: [] }))
    return demoSource.load()
  }
  const response = await fetch('/api/catalog')
  if (response.ok && response.headers.get('content-type')?.includes('application/json')) return response.json()
  if (response.ok && response.headers.get('content-type')?.includes('text/html')) return demoSource.load()
  throw new Error('Catálogo no disponible')
}

async function start() {
  const root = createRoot(document.getElementById('root')!)
  try {
    const catalog = await loadCatalog()
    root.render(<StrictMode><BrowserRouter><Store catalog={catalog} /></BrowserRouter></StrictMode>)
  } catch {
    root.render(<main className="shell section"><h1>El catálogo no está disponible</h1><button onClick={() => window.location.reload()}>Reintentar</button></main>)
  }
}

void start()
