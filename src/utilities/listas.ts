import configPromise from '@payload-config'
import { getPayload } from 'payload'

export type OpcionLista = { id: number; nombre: string; slug: string }

/**
 * Comunas, Servicios o Tipos en el orden que la clienta define arrastrando en el panel.
 * Lo usan los filtros del directorio y el buscador del Home.
 */
export const listarOpciones = async (
  coleccion: 'comunas' | 'servicios' | 'tipos',
): Promise<OpcionLista[]> => {
  const payload = await getPayload({ config: configPromise })
  const { docs } = await payload.find({
    collection: coleccion,
    depth: 0,
    pagination: false,
    sort: '_order',
    select: { nombre: true, slug: true },
  })
  return docs.map(({ id, nombre, slug }) => ({ id, nombre, slug }))
}
