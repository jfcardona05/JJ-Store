export type Condition = 'nuevo' | 'grado-a' | 'grado-a-plus'
export type Availability = 'disponible' | 'ultimas' | 'reservado' | 'pedido' | 'proximamente' | 'agotado' | 'vendido'

export interface Photo {
  src: string
  alt: string
}

export interface Product {
  id: string
  name: string
  brand: string
  model: string
  category: string
  condition: Condition
  availability: Availability
  storage?: string
  color: string
  description: string
  specs: Record<string, string>
  photos: Photo[]
  price?: number
  battery?: number
  notes?: string
  repairs?: string
  featured?: boolean
  createdAt: string
}

export interface InventoryProduct extends Product {
  reference: string
  quantity: number
  visibility: 'publicado' | 'oculto' | 'archivado'
  updatedAt: string
}

export interface Category {
  id: string
  name: string
  image: string
}

export interface CatalogSnapshot {
  mode: 'demo' | 'live'
  categories: Category[]
  products: Product[]
}

export interface CatalogSource {
  load(): CatalogSnapshot | Promise<CatalogSnapshot>
}

export const conditions: Record<Condition, string> = {
  nuevo: 'Nuevo sellado', 'grado-a': 'Grado A', 'grado-a-plus': 'Grado A+',
}

export const availability: Record<Availability, string> = {
  disponible: 'Disponible', ultimas: 'Últimas unidades', reservado: 'Reservado',
  pedido: 'Bajo pedido', proximamente: 'Próximamente', agotado: 'Agotado', vendido: 'Vendido',
}

export const inStock = (product: Product) => product.availability === 'disponible' || product.availability === 'ultimas'
export const pesos = (price: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(price)

export interface CatalogFilters {
  q: string
  category: string
  condition: string
  availability: string
  storage: string
  max: string
  sort: string
}

const normalize = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function filterProducts(products: Product[], filters: CatalogFilters) {
  const terms = normalize(filters.q).trim().split(/\s+/)
  const max = Number(filters.max)
  const matches = products.filter(product => {
    const text = normalize([product.name, product.brand, product.model].join(' '))
    return terms.every(term => text.includes(term))
      && (!filters.category || product.category === filters.category)
      && (!filters.condition || (filters.condition === 'usado' ? product.condition !== 'nuevo' : product.condition === filters.condition))
      && (!filters.availability || (filters.availability === 'stock' ? inStock(product) : product.availability === filters.availability))
      && (!filters.storage || product.storage === filters.storage)
      && (!filters.max || !Number.isFinite(max) || (product.price !== undefined && product.price <= max))
  })
  return matches.sort((a, b) => {
    if (filters.sort === 'precio-asc' || filters.sort === 'precio-desc') {
      if (a.price === undefined) return b.price === undefined ? 0 : 1
      if (b.price === undefined) return -1
      return (a.price - b.price) * (filters.sort === 'precio-asc' ? 1 : -1)
    }
    if (filters.sort === 'recientes') return b.createdAt.localeCompare(a.createdAt)
    return Number(inStock(b)) - Number(inStock(a)) || Number(Boolean(b.featured)) - Number(Boolean(a.featured))
  })
}
