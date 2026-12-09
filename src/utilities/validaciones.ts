/**
 * Validaciones y limpiezas compartidas por los formularios del sitio y el panel.
 * No usan nada del servidor, así que sirven en ambos lados.
 */

export const esEmailValido = (valor: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor)

/**
 * Teléfono chileno: acepta "+56 9 1234 5678", "56912345678", "912345678" o un fijo de 9 dígitos.
 * Devuelve el número normalizado ("+56 9 1234 5678") o null si no es válido.
 */
export const normalizarTelefono = (valor: string): string | null => {
  let digitos = valor.replace(/\D/g, '')
  if (digitos.length === 11 && digitos.startsWith('56')) digitos = digitos.slice(2)
  if (!/^[2-9]\d{8}$/.test(digitos)) return null
  return `+56 ${digitos[0]} ${digitos.slice(1, 5)} ${digitos.slice(5)}`
}

/** Acepta "@usuario" o "https://instagram.com/usuario/" y deja solo "usuario" */
export const limpiarInstagram = (valor: string) =>
  valor
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?].*$/, '')

export const esInstagramValido = (usuario: string) => /^[A-Za-z0-9._]{1,30}$/.test(usuario)

/** Escapa texto escrito por visitantes antes de ponerlo en un correo HTML */
export const escaparHtml = (texto: string) =>
  texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
