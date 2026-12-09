/** Tipos y límites compartidos entre el formulario (navegador) y la acción del servidor */

export const ARCHIVO_MAX_BYTES = 10 * 1024 * 1024

export const ARCHIVO_TIPOS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
}

export type CampoPostulacion =
  | 'nombre'
  | 'apellido'
  | 'email'
  | 'telefono'
  | 'especialidad'
  | 'comunas'
  | 'instagram'
  | 'archivo'
  | 'aceptaPrivacidad'

export type ValoresPostulacion = {
  nombre: string
  apellido: string
  email: string
  telefono: string
  instagram: string
  especialidad: string[]
  comunas: string[]
  aceptaPrivacidad: boolean
}

export type EstadoPostulacion = {
  estado: 'inicial' | 'ok' | 'error'
  mensaje?: string
  errores?: Partial<Record<CampoPostulacion, string>>
  /** Lo que la persona escribió, para no perderlo si hay un error */
  valores?: ValoresPostulacion
}

export type OpcionFormulario = { id: number; nombre: string }
