import type { DefaultTypedEditorState } from '@payloadcms/richtext-lexical'
import type { Metadata } from 'next'
import React from 'react'

import { Divisor } from '@/components/Divisor'
import RichText from '@/components/RichText'
import { textosPorDefecto } from '@/globals/Ajustes'
import { type ClaveLegal, titulosLegales } from '@/globals/Legales'
import type { PaginaLegal as DatosLegal } from '@/payload-types'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { rutas } from '@/utilities/rutas'
import { tieneTexto } from '@/utilities/texto'

const rutasLegales: Record<ClaveLegal, string> = {
  privacidad: rutas.politicaDePrivacidad,
  terminos: rutas.terminosYCondiciones,
}

const descripciones: Record<ClaveLegal, string> = {
  privacidad: 'Cómo muac recopila, usa y protege los datos personales de clientas y profesionales.',
  terminos: 'Condiciones de uso del sitio muac y de la reserva de servicios de maquillaje y peinado.',
}

const formatoFecha = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Santiago',
})

const leerLegal = async (clave: ClaveLegal) => {
  const legales = await getCachedGlobal('legales', 0)()
  const datos: DatosLegal = legales[clave] ?? {}
  const contenido = datos.contenido as DefaultTypedEditorState | null | undefined
  return {
    datos,
    titulo: datos.titulo?.trim() || titulosLegales[clave],
    contenido: tieneTexto(contenido) ? contenido! : null,
    actualizado: datos.actualizado ? formatoFecha.format(new Date(datos.actualizado)) : null,
  }
}

/** Plantilla de Política de privacidad y Términos y condiciones (estilo de títulos de "Trabaja con muac") */
export async function PaginaLegal({ clave }: { clave: ClaveLegal }) {
  const [c, ajustes] = await Promise.all([leerLegal(clave), getCachedGlobal('ajustes', 0)()])
  const email = ajustes.contacto?.email || textosPorDefecto.email

  return (
    <div className="bg-[#fcfcfc]">
      <article className="mx-auto w-full max-w-[1920px] px-5 pb-20 pt-10 md:px-10 md:pt-14 xl:pb-[150px] xl:pt-[100px] xl:px-[100px]">
        <header className="max-w-[1100px]">
          <h1 className="font-titulo text-[34px] font-bold leading-[1.2] text-muac-negro md:text-[45px] md:leading-[60px]">
            {c.titulo}
          </h1>
          <Divisor claseLinea="bg-muac-negro/20" className="mt-[27px]" />
          {c.actualizado && (
            <p className="mt-[27px] font-cuerpo text-[16px] font-medium text-[#6d6e70] md:text-[19px]">
              Última actualización: {c.actualizado}
            </p>
          )}
        </header>

        <div className="mt-10 max-w-[1100px] md:mt-[50px]">
          {c.contenido ? (
            <RichText className="texto-legal" data={c.contenido} enableGutter={false} enableProse={false} />
          ) : (
            <p className="font-cuerpo text-[18px] font-medium leading-[1.6] text-[#4d4d4d] md:text-[21px]">
              Estamos terminando de preparar este documento. Si tienes alguna duda, escríbenos a{' '}
              <a className="text-muac-azul underline underline-offset-2" href={`mailto:${email}`}>
                {email}
              </a>
              .
            </p>
          )}
        </div>
      </article>
    </div>
  )
}

/** Título y descripción para Google. Mientras no haya texto, la página no se indexa. */
export async function metadatosLegal(clave: ClaveLegal): Promise<Metadata> {
  const c = await leerLegal(clave)
  const ruta = rutasLegales[clave]
  const title = `${c.titulo} | muac`
  const description = c.datos.metaDescripcion?.trim() || descripciones[clave]

  return {
    title,
    description,
    alternates: { canonical: ruta },
    openGraph: mergeOpenGraph({ title, description, url: ruta }),
    ...(c.contenido ? {} : { robots: { index: false, follow: true } }),
  }
}
