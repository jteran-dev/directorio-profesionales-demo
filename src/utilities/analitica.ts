/**
 * Envía un evento a Google Analytics 4. Si la persona no aceptó las cookies
 * (GA no está cargado), no hace nada.
 */
export const registrarEvento = (nombre: string, parametros?: Record<string, unknown>) => {
  if (typeof window === 'undefined') return
  const { gtag } = window as unknown as { gtag?: (...args: unknown[]) => void }
  gtag?.('event', nombre, parametros)
}
