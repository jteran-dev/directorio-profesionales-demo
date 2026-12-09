/** Tipos compartidos entre el formulario de consulta (navegador) y la acción del servidor */

export const MENSAJE_MAX = 2000

export type CampoConsulta = 'nombre' | 'apellido' | 'email' | 'telefono' | 'mensaje' | 'aceptaPrivacidad'

export type ValoresConsulta = {
  nombre: string
  apellido: string
  email: string
  telefono: string
  mensaje: string
  aceptaPrivacidad: boolean
}

export type EstadoConsulta = {
  estado: 'inicial' | 'ok' | 'error'
  mensaje?: string
  errores?: Partial<Record<CampoConsulta, string>>
  /** Lo que la persona escribió, para no perderlo si hay un error */
  valores?: ValoresConsulta
}
