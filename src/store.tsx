import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BadgeCheck, BatteryCharging, Box, ChevronDown, Gamepad2, Headphones, Camera, Laptop, Menu, MessageCircle, Search, SlidersHorizontal, Smartphone, Tablet, Watch, X } from 'lucide-react'
import { Link, NavLink, Route, Routes, useLocation, useParams, useSearchParams } from 'react-router-dom'
import type { CatalogFilters, CatalogSnapshot, Product } from './catalog'
import { availability, conditions, filterProducts, inStock, pesos } from './catalog'
import { instagram, whatsapp } from './contact'

const categoryIcons = { celulares: Smartphone, computadores: Laptop, tablets: Tablet, audio: Headphones, consolas: Gamepad2, relojes: Watch }

function Contact({ message, label = 'WhatsApp', className = 'button primary' }: { message: string; label?: string; className?: string }) {
  const url = whatsapp(message)
  return url
    ? <a href={url} target="_blank" rel="noreferrer" className={className}><MessageCircle size={17} />{label}</a>
    : <span className={`${className} unavailable`}><MessageCircle size={17} /> WhatsApp por confirmar</span>
}

function Header() {
  const [menu, setMenu] = useState(false)
  const close = () => setMenu(false)
  return <header className="header"><div className="shell nav">
    <Link to="/" className="brand" aria-label="JJ Store, inicio" onClick={close}><img src="/media/logo.webp" alt="" width="79" height="49" /></Link>
    <nav aria-label="Principal" id="main-nav" className={menu ? 'menu open' : 'menu'}>
      <NavLink to="/" end onClick={close}>Inicio</NavLink>
      <NavLink to="/catalogo" onClick={close}>Catálogo</NavLink>
      <Link to="/catalogo?condition=usado" onClick={close}>Grado A</Link>
      <Link to="/catalogo?availability=pedido" onClick={close}>Bajo pedido</Link>
    </nav>
    <div className="nav-actions">
      <Link to="/catalogo?buscar=1" className="icon-button" aria-label="Buscar productos" onClick={close}><Search size={20} /></Link>
      <Link to="/#contacto" className="button contact-nav" onClick={close}><MessageCircle size={16} /> Contacto</Link>
      <button type="button" className="icon-button toggle" aria-label={menu ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menu} aria-controls="main-nav" onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
    </div>
  </div></header>
}

function ProductCard({ product, demo }: { product: Product; demo: boolean }) {
  const photo = product.photos[0]
  return <article className="product">
    <Link className="product-media" to={`/producto/${product.id}`} aria-label={`Ver ${product.name}`}>
      {photo ? <img src={photo.src} alt={photo.alt} loading="lazy" width="400" height="300" /> : <Box size={50} />}
    </Link>
    <div className="product-body">
      <span className={`status ${product.availability}`}>{availability[product.availability]}{demo ? ' · Ejemplo' : ''}</span>
      <h3><Link to={`/producto/${product.id}`}>{product.name}</Link></h3>
      <p>{[conditions[product.condition], product.storage, product.battery !== undefined ? `Batería ${product.battery}%` : undefined].filter(Boolean).join(' · ')}</p>
      <div className="product-bottom"><strong>{product.price === undefined ? 'Precio a cotizar' : pesos(product.price)}</strong><Link to={`/producto/${product.id}`} className="icon-button" aria-label={`Detalles de ${product.name}`}><ArrowUpRight size={19} /></Link></div>
    </div>
  </article>
}

function ProductGrid({ products, demo }: { products: Product[]; demo: boolean }) {
  return <div className="product-grid">{products.map(product => <ProductCard key={product.id} product={product} demo={demo} />)}</div>
}

function Footer() {
  return <footer><div className="shell footer">
    <div><Link to="/" className="brand" aria-label="JJ Store, inicio"><img src="/media/logo.webp" alt="" width="79" height="49" /></Link><p>Tecnología nueva y Grado A en Colombia.</p></div>
    <nav aria-label="Pie de página"><Link to="/catalogo">Catálogo</Link><Link to="/#contacto">Contacto</Link><Link to="/admin">Administración</Link></nav>
    {instagram && <a href={instagram} target="_blank" rel="noreferrer"><Camera size={18} /> Instagram</a>}
  </div></footer>
}

function Home({ catalog }: { catalog: CatalogSnapshot }) {
  const demo = catalog.mode === 'demo'
  const stock = catalog.products.filter(inStock).slice(0, 4)
  const featured = catalog.products.filter(product => product.featured).slice(0, 4)
  return <>
    <section className="hero">
      <div className="shell hero-content">
        <p className="eyebrow hero-kicker"><span /> TECNOLOGÍA PREMIUM EN COLOMBIA</p>
        <h1>Tecnología a<br />otro <em>nivel.</em></h1>
        <p className="hero-description">Equipos nuevos sellados, celulares Grado A y la tecnología que buscas bajo pedido.</p>
        <div className="actions"><Link to="/catalogo" className="button primary">Explorar catálogo <ArrowUpRight size={19} /></Link><a href="#disponibles" className="button ghost">Ver disponibilidad <ArrowDown size={17} /></a></div>
      </div>
    </section>
    <div className="benefits"><div className="shell benefits-inner">
      <span><Box /> Nuevos sellados</span><span><BadgeCheck /> Celulares Grado A</span><span><MessageCircle /> Atención directa</span>
    </div></div>
    <section className="shell section" id="categorias">
      <div className="section-heading"><div><p className="eyebrow">EXPLORA EL CATÁLOGO</p><h2>Encuentra tu categoría.</h2></div><Link to="/catalogo" className="text-link">Ver todas <ArrowUpRight size={18} /></Link></div>
      <div className="categories">{catalog.categories.map(category => {
        const Icon = categoryIcons[category.id as keyof typeof categoryIcons] ?? Box
        return <Link to={`/catalogo?category=${encodeURIComponent(category.id)}`} className="category" key={category.id}>
          <span className="category-label"><Icon size={19} /> {category.name}</span><ArrowUpRight className="category-arrow" size={19} />
          <img src={category.image} alt="" loading="lazy" width="300" height="180" />
        </Link>
      })}</div>
    </section>
    <section className="shell section" id="disponibles">
      <div className="section-heading"><div>{demo && <p className="eyebrow">INVENTARIO DE DEMOSTRACIÓN</p>}<h2>Disponibles {demo ? 'en la demo' : 'ahora'}.</h2></div><Link to="/catalogo?availability=stock" className="text-link">Ver disponibilidad <ArrowUpRight size={18} /></Link></div>
      {stock.length ? <ProductGrid products={stock} demo={demo} /> : <p>Por el momento no hay equipos disponibles en el catálogo.</p>}
    </section>
    <section className="shell section features">
      <article className="feature grade"><BatteryCharging size={28} /><h2>Grado A, equipo por equipo.</h2><p>Consulta batería, estado estético y observaciones de cada unidad publicada.</p><Link className="button ghost" to="/catalogo?condition=usado">Explorar Grado A <ArrowUpRight size={18} /></Link></article>
      <article className="feature order"><Box size={28} /><h2>¿Buscas algo específico?</h2><p>Explora las referencias bajo pedido y consulta la configuración que necesitas.</p><Link className="button outline" to="/catalogo?availability=pedido">Ver equipos bajo pedido <ArrowUpRight size={18} /></Link></article>
    </section>
    {featured.length > 0 && <section className="shell section"><div className="section-heading"><h2>Equipos destacados.</h2></div><ProductGrid products={featured} demo={demo} /></section>}
    <section className="shell section contact-section" id="contacto">
      <div><p className="eyebrow">CONTACTO</p><h2>Hablemos de tu próximo equipo.</h2><p>Consulta una referencia, cotiza otra configuración o pregunta por la condición de una unidad.</p><div className="actions"><Contact message="Hola, JJ Store. Quisiera consultar por un equipo." />{instagram && <a className="button outline" href={instagram} target="_blank" rel="noreferrer"><Camera size={17} /> Instagram</a>}</div></div>
      <div><h3>Preguntas frecuentes</h3>
        <details><summary>¿Cómo consulto por un equipo?</summary><p>Abre su ficha y usa el botón de WhatsApp cuando el canal oficial esté habilitado.</p></details>
        <details><summary>¿Qué información trae un equipo Grado A?</summary><p>La ficha de cada unidad muestra su estado estético, el porcentaje de batería y las observaciones registradas.</p></details>
        <details><summary>¿Qué significa «bajo pedido»?</summary><p>La referencia se consulta por encargo. La cotización y la disponibilidad se confirman por contacto directo.</p></details>
      </div>
    </section>
  </>
}

function Select({ label, value, onChange, entries, placeholder }: { label: string; value: string; onChange: (value: string) => void; entries: [string, string][]; placeholder?: string }) {
  return <label>{label}<select value={value} onChange={event => onChange(event.target.value)}>
    {placeholder && <option value="">{placeholder}</option>}
    {entries.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
  </select></label>
}

const filterKeys = ['q', 'category', 'condition', 'availability', 'storage', 'max', 'sort'] as const

function Catalog({ catalog }: { catalog: CatalogSnapshot }) {
  const [params, setParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const search = useRef<HTMLInputElement>(null)
  const focus = params.has('buscar')
  useEffect(() => { if (focus) search.current?.focus() }, [focus])
  const filters = Object.fromEntries(filterKeys.map(key => [key, params.get(key) ?? ''])) as unknown as CatalogFilters
  const products = filterProducts(catalog.products, filters)
  const hasFilters = filterKeys.some(key => key !== 'sort' && filters[key])
  const storageOptions = [...new Set(catalog.products.map(product => product.storage).filter(value => value !== undefined))]
  const setFilter = (key: keyof CatalogFilters, value: string) => {
    const next = new URLSearchParams(params)
    next.delete('buscar')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: key === 'q' || key === 'max' })
  }
  return <section className="shell section catalog">
    <p className="eyebrow">CATÁLOGO JJ STORE</p><h1>Explora la tecnología.</h1>
    {catalog.mode === 'demo' && <p className="demo-note">Catálogo de demostración. Las fotos son ilustrativas y el stock y los precios son ficticios.</p>}
    <div className="catalog-bar">
      <label className="searchbox"><Search size={20} /><input ref={search} type="search" aria-label="Buscar por nombre, marca o modelo" placeholder="Busca por nombre, marca o modelo" value={filters.q} onChange={event => setFilter('q', event.target.value)} /></label>
      <Select label="Ordenar" value={filters.sort} onChange={value => setFilter('sort', value)} entries={ [['', 'Disponibilidad'], ['recientes', 'Más recientes'], ['precio-asc', 'Menor precio'], ['precio-desc', 'Mayor precio']] } />
    </div>
    <button className="button outline filter-toggle" type="button" aria-expanded={showFilters} aria-controls="catalog-filters" onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={17} /> Filtros <ChevronDown size={16} /></button>
    <div className="catalog-layout">
      <aside className={`filters ${showFilters ? 'open' : ''}`} id="catalog-filters" aria-label="Filtros del catálogo">
        <div className="filters-heading"><strong>Filtros</strong>{hasFilters && <button className="plain-button" onClick={() => setParams({})}>Limpiar</button>}</div>
        <Select label="Categoría" value={filters.category} onChange={value => setFilter('category', value)} placeholder="Todas" entries={catalog.categories.map(category => [category.id, category.name])} />
        <Select label="Condición" value={filters.condition} onChange={value => setFilter('condition', value)} placeholder="Todas" entries={[['usado', 'Grado A y A+'], ...Object.entries(conditions)]} />
        <Select label="Disponibilidad" value={filters.availability} onChange={value => setFilter('availability', value)} placeholder="Todas" entries={[['stock', 'En stock'], ...Object.entries(availability)]} />
        {storageOptions.length > 0 && <Select label="Almacenamiento" value={filters.storage} onChange={value => setFilter('storage', value)} placeholder="Cualquiera" entries={storageOptions.map(value => [value, value])} />}
        {catalog.products.some(product => product.price !== undefined) && <label>Precio máximo (COP)<input type="number" min="0" step="1" inputMode="numeric" placeholder="Sin límite" value={filters.max} onChange={event => setFilter('max', event.target.value)} /></label>}
      </aside>
      <div><p className="count" aria-live="polite">{products.length} {products.length === 1 ? 'resultado' : 'resultados'}</p>
        {products.length > 0 ? <ProductGrid products={products} demo={catalog.mode === 'demo'} /> : <div className="empty"><Search size={28} /><h2>No encontramos equipos</h2><p>Prueba con otro término o ajusta los filtros.</p>{hasFilters && <button className="button outline" onClick={() => setParams({})}>Limpiar filtros</button>}</div>}
      </div>
    </div>
  </section>
}

function Detail({ catalog }: { catalog: CatalogSnapshot }) {
  const { id } = useParams()
  const product = catalog.products.find(item => item.id === id)
  return product ? <ProductDetail key={product.id} product={product} catalog={catalog} /> : <Missing />
}

function ProductDetail({ product, catalog }: { product: Product; catalog: CatalogSnapshot }) {
  const [activePhoto, setActivePhoto] = useState(0)
  const photo = product.photos[activePhoto]
  const demo = catalog.mode === 'demo'
  const variants = catalog.products.filter(item => item.id !== product.id && item.brand === product.brand && item.model === product.model)
  const related = catalog.products.filter(item => item.id !== product.id && item.category === product.category).slice(0, 3)
  const category = catalog.categories.find(item => item.id === product.category)
  const details = { Modelo: product.model, Color: product.color, Condición: conditions[product.condition], ...(product.storage && { Capacidad: product.storage }), ...(product.battery !== undefined && { Batería: `${product.battery}%` }) }
  const message = `Hola, JJ Store. Quisiera consultar por ${product.name}${product.storage ? ` de ${product.storage}` : ''} en color ${product.color} (${conditions[product.condition]}).`
  return <section className="shell section detail">
    <Link className="text-link back" to={category ? `/catalogo?category=${category.id}` : '/catalogo'}><ArrowLeft size={17} /> {category?.name ?? 'Catálogo'}</Link>
    {demo && <p className="demo-note">Ficha de demostración. Las imágenes y los datos de inventario son ilustrativos.</p>}
    <div className="detail-layout">
      <div className="gallery">
        <div className="gallery-main">{photo ? <img src={photo.src} alt={photo.alt} width="600" height="500" /> : <Box size={60} />}</div>
        {product.photos.length > 1 && <div className="thumbnails">{product.photos.map((item, index) => <button key={item.src} aria-label={`Ver foto ${index + 1}`} aria-pressed={index === activePhoto} onClick={() => setActivePhoto(index)}><img src={item.src} alt="" width="72" height="62" /></button>)}</div>}
      </div>
      <div className="detail-copy"><span className={`status ${product.availability}`}>{availability[product.availability]}{demo ? ' · Ejemplo' : ''}</span>
        <h1>{product.name}</h1><p>{product.description}</p><strong className="price">{product.price === undefined ? 'Precio a cotizar' : pesos(product.price)}</strong>
        <dl className="specs">{Object.entries(details).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        {variants.length > 0 && <div><h2>Variantes</h2><div className="actions">{variants.map(item => <Link className="button outline" key={item.id} to={`/producto/${item.id}`}>{[item.color, item.storage, conditions[item.condition]].filter(Boolean).join(' · ')}</Link>)}</div></div>}
        {product.notes && <p><strong>Observaciones.</strong> {product.notes}</p>}{product.repairs && <p><strong>Reparaciones.</strong> {product.repairs}</p>}
        <Contact message={demo ? `${message} Vi esta referencia en el catálogo de demostración.` : message} label="Consultar por WhatsApp" />
      </div>
    </div>
    <div className="section"><h2>Especificaciones</h2><dl className="specs">{Object.entries(product.specs).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl></div>
    {related.length > 0 && <div className="section"><div className="section-heading"><h2>También te puede interesar.</h2></div><ProductGrid products={related} demo={demo} /></div>}
  </section>
}

function Missing() {
  return <section className="shell section empty"><h1>Página no encontrada</h1><Link className="button primary" to="/catalogo">Volver al catálogo <ArrowRight size={17} /></Link></section>
}

function Admin() {
  return <section className="shell section admin"><h1>Administración de inventario</h1><p>El acceso de propietarios estará disponible cuando se configure la autenticación de Google y la fuente de inventario.</p><Link to="/" className="button outline"><ArrowLeft size={17} /> Volver al inicio</Link></section>
}

export function Store({ catalog }: { catalog: CatalogSnapshot }) {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  return <>
    <a className="skip" href="#contenido">Saltar al contenido</a>
    <Header />
    <main id="contenido" tabIndex={-1}><Routes>
      <Route path="/" element={<Home catalog={catalog} />} />
      <Route path="/catalogo" element={<Catalog catalog={catalog} />} />
      <Route path="/producto/:id" element={<Detail catalog={catalog} />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="*" element={<Missing />} />
    </Routes></main>
    <Footer />
  </>
}
