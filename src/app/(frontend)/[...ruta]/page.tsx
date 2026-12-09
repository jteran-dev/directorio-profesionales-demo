import { notFound } from 'next/navigation'

/**
 * Cualquier dirección que no exista en el sitio cae aquí y muestra la página 404 de muac
 * (not-found.tsx) con el menú y el pie de página. Sin esta ruta Next muestra su 404 genérico,
 * porque el sitio y el panel tienen layouts raíz separados. /admin, /api y las demás rutas
 * del sitio tienen prioridad sobre esta.
 */
export default function RutaInexistente() {
  notFound()
}
