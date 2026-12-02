import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Archive, Box, Camera, Eye, EyeOff, LogOut, Plus, RefreshCw, Search } from 'lucide-react'
import { availability, conditions } from './catalog'
import type { Photo } from './catalog'
import { categories } from './categories'
import type { Action, InventoryItem } from './inventory'

type UploadedPhoto = Photo & { proof?: string }

interface InventoryResponse { items: InventoryItem[]; photoEnabled: boolean }
interface Mutation { action: Action; id?: string; version: number; amount?: number; product?: unknown }

class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

async function api<T>(route: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api/${route}`, { cache: 'no-store', ...options })
  const json = response.headers.get('content-type')?.includes('application/json')
  if (response.status === 204) return undefined as T
  if (!json) throw new ApiError('El acceso de propietarios todavía no está configurado.', 503)
  const data = await response.json()
  if (!response.ok) throw new ApiError(data.error ?? 'No se pudo completar la operación.', response.status)
  return data as T
}

const errorText = (error: unknown) => error instanceof ApiError ? error.message : 'No se pudo conectar. Comprueba tu conexión y actualiza la lista.'
const visibility = { publicado: 'Publicado', oculto: 'Oculto', archivado: 'Archivado' }

export function Admin() {
  const [state, setState] = useState<InventoryResponse>()
  const [error, setError] = useState('')
  const [status, setStatus] = useState(0)
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [archived, setArchived] = useState(false)
  const [editing, setEditing] = useState<InventoryItem | 'new'>()
  const [busy, setBusy] = useState(false)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const formTitle = useRef<HTMLHeadingElement>(null)
  const listTitle = useRef<HTMLHeadingElement>(null)
  const operation = useRef(false)

  const read = async (signal?: AbortSignal) => {
    try {
      const data = await api<InventoryResponse>('inventory', { signal })
      setState(data)
      setError('')
      setStatus(200)
    } catch (failure) {
      if (signal?.aborted) return
      setState(undefined)
      setError(errorText(failure))
      setStatus(failure instanceof ApiError ? failure.status : 503)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    void Promise.resolve().then(() => read(controller.signal))
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (editing) formTitle.current?.focus()
  }, [editing])

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  const closeEditor = () => {
    setEditing(undefined)
    requestAnimationFrame(() => listTitle.current?.focus())
  }

  const refresh = async () => {
    setEditing(undefined)
    setNotice('')
    setBusy(true)
    try { await read() } finally { setBusy(false) }
  }

  const mutate = async (data: Mutation) => {
    if (operation.current) return false
    operation.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await api<{ items: InventoryItem[] }>('inventory', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, operationId: crypto.randomUUID() }),
      })
      setState(current => current && ({ ...current, items: result.items }))
      setNotice('Inventario actualizado.')
      return true
    } catch (failure) {
      setError(errorText(failure))
      if (failure instanceof ApiError && failure.status === 401) {
        setEditing(undefined)
        setState(undefined)
        setStatus(401)
      }
      return false
    } finally {
      operation.current = false
      setBusy(false)
    }
  }

  const signOut = async () => {
    setBusy(true)
    try {
      await api('auth/logout', { method: 'POST' })
      setState(undefined)
      setEditing(undefined)
      setStatus(401)
      setError('')
      setNotice('Sesión cerrada.')
    } catch (failure) {
      setError(errorText(failure))
    } finally { setBusy(false) }
  }

  const items = state?.items.filter(item => (item.visibility === 'archivado') === archived &&
    [item.name, item.brand, item.model, item.reference].some(value => value.toLocaleLowerCase('es-CO').includes(query.trim().toLocaleLowerCase('es-CO')))) ?? []
  const denied = new URLSearchParams(window.location.search).get('acceso') === 'denegado'
  return <section className="shell section admin">
    <div className="admin-header">
      <div><p className="eyebrow">JJ STORE</p><h1>Inventario</h1></div>
      {state && <button className="button outline" type="button" onClick={() => void signOut()} disabled={busy}><LogOut size={17} /> Salir</button>}
    </div>
    {error && <p ref={errorRef} tabIndex={-1} role="alert" className="admin-error">{error}</p>}
    {notice && <p role="status" className="admin-notice">{notice}</p>}
    {!state && <div className="admin-panel">
      <h2>Acceso de propietarios</h2>
      {status === 0 && <p role="status">Verificando acceso…</p>}
      {status === 401 && <><p>{denied ? 'Google no autorizó esta cuenta. Selecciona una cuenta de propietario.' : 'Usa la cuenta de Google autorizada para gestionar el inventario.'}</p><a className="button primary" href="/api/auth/login">Continuar con Google</a></>}
      {status === 503 && <button className="button outline" type="button" disabled={busy} onClick={() => void refresh()}><RefreshCw size={17} /> Reintentar</button>}
    </div>}
    {state && <>
      <div className="admin-toolbar">
        <label className="searchbox"><Search size={19} /><input type="search" aria-label="Buscar en inventario" value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar nombre o referencia" /></label>
        <div className="actions">
          <button className="button outline" type="button" disabled={busy} onClick={() => void refresh()}><RefreshCw size={17} /> Actualizar</button>
          <button className="button primary" type="button" disabled={busy || !!editing} onClick={() => setEditing('new')}><Plus size={18} /> Agregar producto</button>
        </div>
      </div>
      {editing && <Editor titleRef={formTitle} key={editing === 'new' ? 'new' : editing.id} item={editing === 'new' ? undefined : editing} photoEnabled={state.photoEnabled} busy={busy} cancel={closeEditor} save={async product => {
        const current = editing === 'new' ? undefined : editing
        if (await mutate({ action: 'save', id: current?.id, version: current?.version ?? 0, product })) closeEditor()
      }} />}
      <div className="admin-list-heading">
        <h2 ref={listTitle} tabIndex={-1}>{archived ? 'Archivo' : 'Productos'}</h2>
        <button type="button" className="button outline" aria-pressed={archived} onClick={() => setArchived(!archived)}><Archive size={17} /> {archived ? 'Ver activos' : 'Ver archivo'}</button>
      </div>
      {items.length === 0 && <p>{query ? 'No hay coincidencias.' : archived ? 'El archivo está vacío.' : 'Aún no hay productos registrados.'}</p>}
      <div className="admin-list">{items.map(item => <ItemCard key={`${item.id}:${item.version}`} item={item} busy={busy || !!editing} edit={() => setEditing(item)} mutate={mutate} />)}</div>
    </>}
  </section>
}

const count = (label: string, amount: number) => <div><dt>{label}</dt><dd>{amount}</dd></div>
const stockActions = {
  reserve: 'Reservar', release: 'Liberar reserva', sell: 'Marcar venta libre', 'sell-reserved': 'Marcar venta reservada',
}

function ItemCard({ item, busy, edit, mutate }: { item: InventoryItem; busy: boolean; edit: () => void; mutate: (data: Mutation) => Promise<boolean> }) {
  const [movement, setMovement] = useState<keyof typeof stockActions>()
  const [confirmArchive, setConfirmArchive] = useState(false)
  const available = item.quantity - item.reserved
  const archived = item.visibility === 'archivado'
  const submit = (action: Action, amount?: number) => mutate({ action, amount, id: item.id, version: item.version })
  const reservedAction = movement === 'release' || movement === 'sell-reserved'
  const canPublish = item.quantity > 0 || ['pedido', 'proximamente'].includes(item.availability)
  return <article className="admin-item">
    <div className="admin-item-heading">
      <div className="admin-thumb">{item.photos[0] ? <img src={item.photos[0].src} alt="" loading="lazy" /> : <Box size={25} />}</div>
      <div><h3>{item.name}</h3><p>{item.reference} · {conditions[item.condition]}{item.storage && ` · ${item.storage}`}</p></div>
      <span className={`status ${item.availability}`}>{availability[item.availability]} · {visibility[item.visibility]}</span>
    </div>
    <dl className="admin-counts">{count('En existencia', item.quantity)}{count('Libres', available)}{count('Reservadas', item.reserved)}</dl>
    {archived
      ? <button className="button outline" type="button" disabled={busy} onClick={() => void submit('hide')}>Restaurar como oculto</button>
      : <div className="actions">
        <button className="button outline" type="button" disabled={busy} onClick={edit}>Editar</button>
        {item.visibility === 'publicado'
          ? <button className="button outline" type="button" disabled={busy} onClick={() => void submit('hide')}><EyeOff size={16} /> Ocultar</button>
          : <button className="button outline" type="button" disabled={busy || !canPublish} onClick={() => void submit('publish')}><Eye size={16} /> Publicar</button>}
        <button className="button outline" type="button" disabled={busy || !available} onClick={() => { setMovement('reserve'); setConfirmArchive(false) }}>Reservar</button>
        {item.reserved > 0 && <button className="button outline" type="button" disabled={busy} onClick={() => { setMovement('release'); setConfirmArchive(false) }}>Liberar</button>}
        {available > 0 && <button className="button outline" type="button" disabled={busy} onClick={() => { setMovement('sell'); setConfirmArchive(false) }}>Vender{item.reserved > 0 && ' libre'}</button>}
        {item.reserved > 0 && <button className="button outline" type="button" disabled={busy} onClick={() => { setMovement('sell-reserved'); setConfirmArchive(false) }}>Vender reserva</button>}
        <button className="button outline" type="button" disabled={busy || !!item.reserved} onClick={() => { setConfirmArchive(true); setMovement(undefined) }}>Archivar</button>
      </div>}
    {confirmArchive && <form className="admin-movement" onSubmit={event => { event.preventDefault(); void submit('archive') }}>
      <p>¿Archivar {item.reference}? La ficha dejará de aparecer en el catálogo.</p>
      <button className="button primary" disabled={busy}>Confirmar archivo</button>
      <button className="button outline" type="button" disabled={busy} onClick={() => setConfirmArchive(false)}>Cancelar</button>
    </form>}
    {movement && <form key={movement} className="admin-movement" onSubmit={event => {
      event.preventDefault()
      void submit(movement, Number(new FormData(event.currentTarget).get('units')))
    }}>
      <label>{stockActions[movement]} · unidades<input name="units" type="number" inputMode="numeric" min="1" max={reservedAction ? item.reserved : available} defaultValue="1" required /></label>
      <div className="actions"><button className="button primary" disabled={busy}>Confirmar</button><button className="button outline" type="button" onClick={() => setMovement(undefined)}>Cancelar</button></div>
    </form>}
  </article>
}

function Editor({ item, photoEnabled, busy, cancel, save, titleRef }: {
  item?: InventoryItem; photoEnabled: boolean; busy: boolean; cancel: () => void
  save: (product: unknown) => Promise<void>; titleRef: React.RefObject<HTMLHeadingElement | null>
}) {
  const [condition, setCondition] = useState(item?.condition ?? 'nuevo')
  const [photos, setPhotos] = useState<UploadedPhoto[]>(item?.photos ?? [])
  const [uploading, setUploading] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const used = condition !== 'nuevo'
  const upload = async (files: File[]) => {
    setUploading(true)
    setPhotoError('')
    try {
      for (const file of files.slice(0, 6 - photos.length)) {
        const photo = await api<UploadedPhoto>('photos', { method: 'POST', body: file })
        setPhotos(current => [...current, photo])
      }
    } catch (failure) { setPhotoError(errorText(failure)) }
    finally { setUploading(false) }
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (key: string) => String(form.get(key) ?? '')
    if (used && !photos.length) { setPhotoError('Agrega una foto real de la unidad antes de guardar.'); return }
    const specs = Object.fromEntries(text('specs').split('\n').filter(line => line.includes(':')).map(line => {
      const index = line.indexOf(':')
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()]
    }))
    void save({
      condition, category: used ? 'celulares' : text('category'), reference: text('reference'),
      name: text('name'), brand: text('brand'), model: text('model'), color: text('color'),
      storage: text('storage'), notes: text('notes'), repairs: text('repairs'), description: text('description'),
      price: text('price') ? Number(text('price')) : undefined, featured: form.has('featured'),
      quantity: used ? (item?.quantity ?? 1) : Number(text('quantity')),
      battery: used ? Number(text('battery')) : undefined, photos, specs, zeroStatus: text('zeroStatus'),
    })
  }

  return <form onSubmit={submit} className="admin-panel admin-editor">
    <h2 ref={titleRef} tabIndex={-1}>{item ? 'Editar producto' : 'Agregar producto'}</h2>
    <fieldset disabled={busy || uploading}>
      <legend>Datos del equipo</legend>
      <div className="admin-fields">
        <label>Referencia interna<input name="reference" required maxLength={60} defaultValue={item?.reference} /></label>
        <label>Nombre público<input name="name" required maxLength={120} defaultValue={item?.name} /></label>
        <label>Marca<input name="brand" required maxLength={120} defaultValue={item?.brand} /></label>
        <label>Modelo<input name="model" required maxLength={120} defaultValue={item?.model} /></label>
        <label>Condición<select value={condition} onChange={event => setCondition(event.target.value as InventoryItem['condition'])}>
          {Object.entries(conditions).filter(([key]) => !item || (key === 'nuevo') === (item.condition === 'nuevo')).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        {used ? <label>Categoría<input value="Celulares" readOnly /></label> : <label>Categoría<select name="category" defaultValue={item?.category}>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>}
        <label>Color<input name="color" required maxLength={60} defaultValue={item?.color} /></label>
        <label>Almacenamiento<input name="storage" required={used} maxLength={60} placeholder="Ej. 128 GB" defaultValue={item?.storage} /></label>
        <label>Precio público (COP)<input name="price" type="number" min="1" max="1000000000" inputMode="numeric" placeholder="A cotizar" defaultValue={item?.price} /></label>
        <label>Unidades<input key={used ? 'individual' : 'lote'} name="quantity" type="number" min={item?.reserved ?? (used && !item ? 1 : 0)} max={used ? 1 : 10000} inputMode="numeric" defaultValue={item?.quantity ?? 1} readOnly={used} required /></label>
        {used
          ? <label>Batería (%)<input name="battery" type="number" min="0" max="100" inputMode="numeric" required defaultValue={item?.battery} /></label>
          : <label>Estado sin stock<select name="zeroStatus" defaultValue={item?.availability === 'pedido' || item?.availability === 'proximamente' ? item.availability : ''}><option value="">Agotado</option><option value="pedido">Bajo pedido</option><option value="proximamente">Próximamente</option></select></label>}
        <label className="admin-check"><input name="featured" type="checkbox" defaultChecked={item?.featured} /> Destacar en el sitio</label>
        {used && <><label className="full">Estado estético<textarea name="notes" required maxLength={600} defaultValue={item?.notes} /></label><label className="full">Reparaciones<textarea name="repairs" maxLength={600} defaultValue={item?.repairs} /></label></>}
        <label className="full">Descripción pública<textarea name="description" maxLength={1500} defaultValue={item?.description} /></label>
        <label className="full">Especificaciones (una por línea, «Campo: valor»)<textarea name="specs" maxLength={3200} defaultValue={Object.entries(item?.specs ?? {}).map(([key, value]) => `${key}: ${value}`).join('\n')} /></label>
      </div>
    </fieldset>
    <fieldset disabled={busy || uploading}>
      <legend>Fotos {used && 'reales de la unidad'}</legend>
      <div className="admin-photos">{photos.map((photo, index) => <div key={photo.src}>
        <img src={photo.src} alt="" /><button className="button outline" type="button" onClick={() => setPhotos(current => current.filter((_, position) => position !== index))}>Quitar foto {index + 1}</button>
      </div>)}</div>
      {photoEnabled && photos.length < 6 && <label className="admin-upload"><Camera size={18} /> Agregar fotos del teléfono<input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/heic,.heic,.heif" onChange={event => {
        const files = Array.from(event.target.files ?? [])
        event.target.value = ''
        if (files.length) void upload(files)
      }} /></label>}
      {photoEnabled ? <p>Usa imágenes del equipo. Hasta seis fotos, 10 MB por archivo.</p> : <p>La carga requiere configurar Cloudinary.</p>}
    </fieldset>
    {uploading && <p role="status">Subiendo fotografías…</p>}
    {photoError && <p role="alert" className="admin-error">{photoError}</p>}
    <div className="actions admin-save"><button className="button primary" disabled={busy || uploading}>Guardar producto</button><button className="button outline" type="button" disabled={busy || uploading} onClick={cancel}>Cancelar</button></div>
  </form>
}
