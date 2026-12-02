import type { Category } from './catalog.ts'

const media = (file: string) => `/media/${file}.webp`
export const categories: Category[] = [
  { id: 'celulares', name: 'Celulares', image: media('iphone') },
  { id: 'computadores', name: 'Computadores', image: media('mac') },
  { id: 'tablets', name: 'Tablets', image: media('ipad') },
  { id: 'audio', name: 'Audio', image: media('audio') },
  { id: 'consolas', name: 'Consolas', image: media('ps5') },
  { id: 'relojes', name: 'Relojes', image: media('watch') },
  { id: 'accesorios', name: 'Accesorios', image: media('accesorios') },
]
