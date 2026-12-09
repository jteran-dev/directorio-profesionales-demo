import configPromise from '@payload-config'
import { getPayload } from 'payload'

import type { Modalidad } from '@/components/Reserva/tipos'
import type { Media } from '@/payload-types'

import { conReservaEnLinea } from './membresia'
import { esIdReservo } from './reservo'

/**
 * Datos de una profesional para reservar: solo si está publicada (activa y con membresía al día,
 * regla pública de la colección). `uuidReservo` es null si no tiene un ID de Reservo válido o si su
 * plan es el Básico (sin reserva en línea).
 */
export const cargarProfesionalReserva = async (slug: string) => {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null

  const payload = await getPayload({ config: configPromise })
  const { docs } = await payload.find({
    collection: 'profesionales',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
    pagination: false,
    overrideAccess: false,
    select: {
      nombre: true,
      slug: true,
      foto: true,
      modalidad: true,
      reservoId: true,
      reservoUrl: true,
      direccionLocal: true,
      membresia: { plan: true },
    },
  })
  const profesional = docs[0]
  if (!profesional) return null

  const conReserva = conReservaEnLinea(profesional.membresia?.plan)
  const foto = typeof profesional.foto === 'object' && profesional.foto ? (profesional.foto as Media) : null

  return {
    id: profesional.id,
    slug: profesional.slug,
    nombre: profesional.nombre,
    foto: foto?.url ? { url: foto.url, alt: foto.alt || profesional.nombre } : null,
    modalidades: (profesional.modalidad ?? []) as Modalidad[],
    direccionLocal: profesional.direccionLocal?.trim() || null,
    conReserva,
    uuidReservo: conReserva && esIdReservo(profesional.reservoId) ? profesional.reservoId.trim() : null,
    reservoUrl: conReserva ? profesional.reservoUrl || null : null,
  }
}

export type ProfesionalReserva = NonNullable<Awaited<ReturnType<typeof cargarProfesionalReserva>>>
