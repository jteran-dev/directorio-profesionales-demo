import { type CollectionBeforeChangeHook, ValidationError } from 'payload'

/**
 * Profesionales, comunas, servicios y tipos comparten la dirección /profesionales/<slug>
 * (perfil o página por comuna / servicio / tipo). Este hook evita que dos usen el mismo slug.
 */
const COLECCIONES = {
  profesionales: 'una profesional',
  comunas: 'una comuna',
  servicios: 'un servicio',
  tipos: 'un tipo de servicio',
} as const

type Coleccion = keyof typeof COLECCIONES

export const slugSinChoques: CollectionBeforeChangeHook = async ({ data, originalDoc, req, collection }) => {
  const slug: unknown = data?.slug
  if (typeof slug !== 'string' || !slug || slug === originalDoc?.slug) return data

  for (const otra of Object.keys(COLECCIONES) as Coleccion[]) {
    if (otra === collection.slug) continue
    const { totalDocs } = await req.payload.count({ collection: otra, where: { slug: { equals: slug } }, req })
    if (totalDocs > 0) {
      throw new ValidationError({
        collection: collection.slug,
        errors: [
          {
            path: 'slug',
            message: `La dirección "${slug}" ya la usa ${COLECCIONES[otra]} (/profesionales/${slug}). Cambia el slug para que no se confundan.`,
          },
        ],
      })
    }
  }
  return data
}
