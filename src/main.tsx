import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/instrument-sans'
import './styles.css'
import { Store } from './store'
import { demoSource } from './demo'

async function start() {
  const root = createRoot(document.getElementById('root')!)
  try {
    const catalog = await demoSource.load()
    root.render(<StrictMode><BrowserRouter><Store catalog={catalog} /></BrowserRouter></StrictMode>)
  } catch {
    root.render(<main className="shell section"><h1>El catálogo no está disponible</h1><button onClick={() => window.location.reload()}>Reintentar</button></main>)
  }
}

void start()
