const configuredNumber = import.meta.env.VITE_WHATSAPP_NUMBER?.trim() ?? ''
const number = /^[1-9]\d{7,14}$/.test(configuredNumber) ? configuredNumber : ''

export function whatsapp(message: string) {
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : undefined
}

const social = import.meta.env.VITE_INSTAGRAM_URL?.trim() ?? ''
export const instagram = /^https:\/\/(www\.)?instagram\.com\/[\w.]+\/?$/.test(social) ? social : undefined
