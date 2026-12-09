import { headers } from 'next/headers'

/**
 * Límite de envíos por visitante para los formularios públicos (antispam).
 * Se guarda en memoria: alcanza para un solo servidor (el VPS) y se reinicia al reiniciar el sitio.
 */
const registros = new Map<string, number[]>()

export const ipDelVisitante = async () => {
  const cabeceras = await headers()
  return (
    cabeceras.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    cabeceras.get('x-real-ip') ||
    'desconocida'
  )
}

/** true si el visitante todavía puede enviar (por defecto: 5 envíos cada 10 minutos por formulario) */
export const permitirEnvio = (clave: string, maximo = 5, ventanaMs = 10 * 60_000) => {
  const ahora = Date.now()
  const recientes = (registros.get(clave) ?? []).filter((t) => ahora - t < ventanaMs)

  if (recientes.length >= maximo) {
    registros.set(clave, recientes)
    return false
  }

  recientes.push(ahora)
  registros.set(clave, recientes)

  // Limpieza para que el mapa no crezca sin fin
  if (registros.size > 5000) {
    for (const [k, tiempos] of registros) {
      if (!tiempos.some((t) => ahora - t < ventanaMs)) registros.delete(k)
    }
  }
  return true
}

/**
 * Antispam sin captcha: el campo trampa ("sitio_web") debe venir vacío y el formulario
 * no puede enviarse en menos de 3 segundos desde que se abrió (los robots lo hacen al instante).
 */
export const pareceRobot = (formData: FormData) => {
  const trampa = String(formData.get('sitio_web') ?? '')
  const inicio = Number(formData.get('inicio'))
  const transcurrido = Date.now() - inicio
  return trampa !== '' || !Number.isFinite(inicio) || transcurrido < 3000 || transcurrido > 86_400_000
}
