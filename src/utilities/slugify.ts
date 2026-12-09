import type { CollectionBeforeValidateHook, Field, RowField } from 'payload'
import { slugField } from 'payload'

/**
 * Convierte un texto en slug para URLs, quitando tildes y la ñ.
 * Ej: "Ñuñoa" → "nunoa", "Colina/Chicureo" → "colina-chicureo"
 */
export const slugify = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Versión para usar en `slugField({ slugify: slugifyCampo })` */
export const slugifyCampo = ({ valueToSlugify }: { valueToSlugify?: unknown }) =>
  typeof valueToSlugify === 'string' ? slugify(valueToSlugify) : undefined

/**
 * Campo slug con textos en español. Se genera solo a partir de `useAsSlug`
 * (por defecto el campo `nombre`) usando `slugify`.
 */
export const campoSlug = (useAsSlug = 'nombre'): RowField =>
  slugField({
    useAsSlug,
    slugify: slugifyCampo,
    overrides: (row) => {
      row.fields = row.fields.map((campo: Field) => {
        if ('name' in campo && campo.name === 'slug') {
          return {
            ...campo,
            label: 'Slug (parte final de la URL)',
            admin: {
              ...campo.admin,
              description: 'Se genera solo. Cámbialo únicamente si sabes lo que haces: cambia la dirección de la página.',
            },
          } as Field
        }
        if ('name' in campo && campo.name === 'generateSlug') {
          return {
            ...campo,
            admin: {
              ...campo.admin,
              description: 'Si está activo, el slug se genera solo al guardar.',
            },
          } as Field
        }
        return campo
      })
      return row
    },
  })

/**
 * Si un documento llega sin slug (por ejemplo, creado desde un script o desde
 * el formulario de postulación), lo genera a partir del campo `nombre`.
 * El panel ya lo genera solo mientras escribes; esto cubre el resto de casos.
 */
export const slugDesdeNombre: CollectionBeforeValidateHook = ({ data }) => {
  if (data && !data.slug && typeof data.nombre === 'string') {
    data.slug = slugify(data.nombre)
  }
  return data
}
