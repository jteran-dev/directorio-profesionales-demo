import { rutas } from './rutas'

/**
 * Recuerda la última búsqueda del directorio (con sus filtros) mientras la pestaña
 * esté abierta, para que "Volver a resultados" del perfil regrese a ella.
 * Solo corre en el navegador; si el navegador bloquea el almacenamiento, no pasa nada.
 */
const CLAVE = 'muac-ultima-busqueda'

export const guardarBusqueda = (url: string) => {
  try {
    sessionStorage.setItem(CLAVE, url)
  } catch {
    // Navegación privada o almacenamiento bloqueado: se usa el directorio sin filtros
  }
}

export const leerBusqueda = (): string | null => {
  try {
    const valor = sessionStorage.getItem(CLAVE)
    // Solo se acepta una dirección del directorio (nunca otra página ni otro sitio)
    return valor && /^\/profesionales(\?[\w\-=&,%.]*)?$/.test(valor) ? valor : null
  } catch {
    return null
  }
}

export const DIRECTORIO = rutas.profesionales
