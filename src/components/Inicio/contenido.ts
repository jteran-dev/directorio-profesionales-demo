import { textosInicio } from '@/globals/Inicio'
import type { Inicio, Media } from '@/payload-types'

/** Foto elegida en el panel, lista para <Image>. null = se usa la del diseño. */
export type FotoPanel = { url: string; alt: string; posicion?: string } | null

const esMedia = (valor: unknown): valor is Media =>
  typeof valor === 'object' && valor !== null && Boolean((valor as Media).url)

/** Foto del panel con su punto de enfoque (para que el recorte no corte la cara) */
export const fotoPanel = (valor: unknown): FotoPanel =>
  esMedia(valor)
    ? {
        url: valor.url!,
        alt: valor.alt ?? '',
        posicion:
          valor.focalX != null && valor.focalY != null
            ? `${valor.focalX}% ${valor.focalY}%`
            : undefined,
      }
    : null

/** Un campo vacío usa el texto del diseño */
const texto = (valor: string | null | undefined, porDefecto: string) => valor?.trim() || porDefecto

/** Slug del tipo de evento elegido en el panel (la relación llega completa con depth 1) */
const slugTipo = (valor: unknown, porDefecto: string) =>
  typeof valor === 'object' && valor !== null && 'slug' in valor && typeof valor.slug === 'string'
    ? valor.slug
    : porDefecto

/** Textos y fotos de la portada desde el panel (global "Inicio"), con el diseño como respaldo */
export const leerInicio = (datos: Partial<Inicio>) => {
  const d = textosInicio
  const { portada, comoFunciona, destacadas, reserva, tiposDeServicio } = datos
  const pasos = [comoFunciona?.paso1, comoFunciona?.paso2, comoFunciona?.paso3]
  const tarjetas = [tiposDeServicio?.tarjeta1, tiposDeServicio?.tarjeta2, tiposDeServicio?.tarjeta3]

  return {
    portada: {
      titulo: texto(portada?.titulo, d.portada.titulo),
      bajada: texto(portada?.bajada, d.portada.bajada),
      textoBoton: texto(portada?.textoBoton, d.portada.textoBoton),
      foto: fotoPanel(portada?.imagen),
    },
    comoFunciona: {
      antetitulo: texto(comoFunciona?.antetitulo, d.comoFunciona.antetitulo),
      titulo: texto(comoFunciona?.titulo, d.comoFunciona.titulo),
      bajada: texto(comoFunciona?.bajada, d.comoFunciona.bajada),
      pasos: d.comoFunciona.pasos.map((porDefecto, i) => ({
        titulo: texto(pasos[i]?.titulo, porDefecto.titulo),
        texto: texto(pasos[i]?.texto, porDefecto.texto),
      })),
      foto: fotoPanel(comoFunciona?.imagen),
    },
    destacadas: {
      titulo: texto(destacadas?.titulo, d.destacadas.titulo),
      textoBoton: texto(destacadas?.textoBoton, d.destacadas.textoBoton),
    },
    reserva: {
      titulo: texto(reserva?.titulo, d.reserva.titulo),
      bajada: texto(reserva?.bajada, d.reserva.bajada),
      textoBoton: texto(reserva?.textoBoton, d.reserva.textoBoton),
      foto: fotoPanel(reserva?.imagen),
    },
    tiposDeServicio: {
      titulo: texto(tiposDeServicio?.titulo, d.tiposDeServicio.titulo),
      tarjetas: d.tiposDeServicio.tarjetas.map((porDefecto, i) => ({
        texto: texto(tarjetas[i]?.texto, porDefecto.texto),
        tipo: slugTipo(tarjetas[i]?.tipo, porDefecto.tipo),
        foto: fotoPanel(tarjetas[i]?.imagen),
      })),
    },
    google: {
      titulo: texto(datos.metaTitulo, d.google.titulo),
      descripcion: texto(datos.metaDescripcion, d.google.descripcion),
    },
  }
}

export type ContenidoInicio = ReturnType<typeof leerInicio>
