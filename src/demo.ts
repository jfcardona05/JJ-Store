import type { CatalogSource, Category, Product } from './catalog'

const media = (file: string) => `/media/${file}.webp`
const categories: Category[] = [
  { id: 'celulares', name: 'Celulares', image: media('iphone') },
  { id: 'computadores', name: 'Computadores', image: media('mac') },
  { id: 'tablets', name: 'Tablets', image: media('ipad') },
  { id: 'audio', name: 'Audio', image: media('audio') },
  { id: 'consolas', name: 'Consolas', image: media('ps5') },
  { id: 'relojes', name: 'Relojes', image: media('watch') },
  { id: 'accesorios', name: 'Accesorios', image: media('accesorios') },
]

function example(product: Omit<Product, 'createdAt' | 'photos'>, images: string[], day: number): Product {
  return {
    ...product,
    createdAt: `2026-01-${String(day).padStart(2, '0')}`,
    photos: images.map(file => ({ src: media(file), alt: `Imagen ilustrativa de la familia ${product.name}` })),
  }
}

const products: Product[] = [
  example({
    id: 'iphone-17-pro', name: 'iPhone 17 Pro', model: '17 Pro', brand: 'Apple', category: 'celulares',
    condition: 'nuevo', availability: 'disponible', storage: '256 GB', color: 'Naranja', featured: true,
    description: 'Un ejemplo de celular nuevo sellado con capacidad y acabado definidos.',
    specs: { Capacidad: '256 GB', Acabado: 'Naranja' },
  }, ['iphone'], 8),
  example({
    id: 'iphone-15-pro', name: 'iPhone 15 Pro', model: '15 Pro', brand: 'Apple', category: 'celulares',
    condition: 'grado-a', availability: 'disponible', storage: '128 GB', color: 'Titanio azul', battery: 94,
    price: 3450000, featured: true, description: 'Ejemplo de cómo se presenta una unidad de segunda mano en el catálogo.',
    specs: { Procesador: 'A17 Pro', Pantalla: '6,1 pulgadas', Puerto: 'USB-C' },
    notes: 'Observación de ejemplo: marcas leves en el marco.', repairs: 'Información de reparaciones pendiente para este ejemplo.',
  }, ['iphone-azul'], 7),
  example({
    id: 'macbook-air', name: 'MacBook Air 13″', model: 'MacBook Air', brand: 'Apple', category: 'computadores',
    condition: 'nuevo', availability: 'ultimas', storage: '512 GB', color: 'Azul cielo', featured: true,
    description: 'Una configuración de ejemplo para estudio, trabajo y uso diario.',
    specs: { Pantalla: '13 pulgadas', Memoria: '16 GB', Almacenamiento: '512 GB SSD' },
  }, ['mac'], 6),
  example({
    id: 'airpods-pro', name: 'AirPods Pro', model: 'AirPods Pro', brand: 'Apple', category: 'audio',
    condition: 'nuevo', availability: 'disponible', color: 'Blanco',
    description: 'Audífonos inalámbricos con estuche de carga.',
    specs: { Conexión: 'Bluetooth', Carga: 'USB-C' },
  }, ['airpods'], 5),
  example({
    id: 'ipad-air', name: 'iPad Air 11″', model: 'iPad Air', brand: 'Apple', category: 'tablets',
    condition: 'nuevo', availability: 'pedido', storage: '256 GB', color: 'Azul',
    description: 'Configuración de ejemplo para un equipo solicitado bajo pedido.',
    specs: { Pantalla: '11 pulgadas', Conexión: 'Wi-Fi' },
  }, ['ipad'], 4),
  example({
    id: 'playstation-5', name: 'PlayStation 5', model: 'PS5', brand: 'Sony', category: 'consolas',
    condition: 'nuevo', availability: 'pedido', color: 'Blanco',
    description: 'Consola con control inalámbrico. Consulta la edición que buscas.',
    specs: { Control: 'DualSense' },
  }, ['ps5', 'consola'], 3),
  example({
    id: 'apple-watch', name: 'Apple Watch', model: 'Apple Watch Series', brand: 'Apple', category: 'relojes',
    condition: 'nuevo', availability: 'pedido', color: 'Negro',
    description: 'Reloj inteligente para entrenamiento y uso diario.',
    specs: { Conexión: 'GPS' },
  }, ['watch'], 2),
  example({
    id: 'cable-usb-c', name: 'Cable USB-C', model: 'USB-C', brand: 'Apple', category: 'accesorios',
    condition: 'nuevo', availability: 'pedido', color: 'Blanco',
    description: 'Ejemplo de accesorio de carga y transferencia de datos.',
    specs: { Conector: 'USB-C' },
  }, ['cables'], 1),
]

export const demoSource: CatalogSource = {
  load: () => ({ mode: 'demo', categories, products }),
}
