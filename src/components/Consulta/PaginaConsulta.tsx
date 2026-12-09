import type { Metadata } from 'next'
import Image from 'next/image'
import React from 'react'

import type { TipoConsulta } from '@/collections/Consultas'
import { Divisor } from '@/components/Divisor'
import { type ClavePagina, type TextosPagina, textosPaginas } from '@/globals/GiftcardsYClases'
import type { Media, PaginaConsulta as PaginaConsultaDatos } from '@/payload-types'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { rutas } from '@/utilities/rutas'

import { FormularioConsulta } from './FormularioConsulta'

/** Lo que cambia entre las dos páginas además de los textos editables */
const configuracion: Record<
  ClavePagina,
  { tipo: TipoConsulta; ruta: string; imagen: { src: string; alt: string; posicion: string } }
> = {
  giftcards: {
    tipo: 'giftcard',
    ruta: rutas.giftcards,
    imagen: { src: '/marca/giftcards.webp', alt: 'Peinadora armando un moño a una clienta', posicion: 'center' },
  },
  clasesGrupales: {
    tipo: 'clase_grupal',
    ruta: rutas.clasesGrupales,
    // Provisoria: el Figma no trae foto para esta página
    imagen: { src: '/marca/tipo-editorial.webp', alt: 'Mujer maquillándose frente a un espejo', posicion: '50% 30%' },
  },
}

const esMedia = (valor: unknown): valor is Media =>
  typeof valor === 'object' && valor !== null && Boolean((valor as Media).url)

/** Textos de la página desde el panel; un campo vacío usa el texto del diseño */
const leerPagina = async (clave: ClavePagina) => {
  const global = await getCachedGlobal('giftcards-y-clases', 1)()
  const datos: PaginaConsultaDatos = global[clave] ?? {}
  const porDefecto = textosPaginas[clave]
  const texto = (campo: Exclude<keyof TextosPagina, 'descripcion'>) =>
    datos[campo]?.trim() || porDefecto[campo]

  return {
    datos,
    titulo: texto('titulo'),
    bajada: texto('bajada'),
    tituloFormulario: texto('tituloFormulario'),
    placeholderMensaje: texto('placeholderMensaje'),
    nota: texto('nota'),
    pasos: [texto('paso1'), texto('paso2'), texto('paso3')],
  }
}

/** Plantilla compartida de Giftcards y Clases grupales (Figma "Giftcards") */
export async function PaginaConsulta({ clave }: { clave: ClavePagina }) {
  const c = await leerPagina(clave)
  const { tipo, imagen } = configuracion[clave]
  const foto = esMedia(c.datos.imagen) ? c.datos.imagen : null
  const idTitulo = `titulo-${clave}`

  return (
    <div className="bg-[#fcfcfc]">
      <div className="mx-auto grid w-full max-w-[1920px] items-start gap-12 px-5 pb-16 pt-10 md:px-10 md:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-10 xl:grid-cols-[minmax(0,921fr)_minmax(0,699fr)] xl:pb-[130px] xl:pt-[100px] xl:gap-[100px] xl:px-[100px]">
        <section aria-labelledby={idTitulo}>
          <h1
            className="font-titulo text-[34px] font-bold leading-[1.2] text-muac-negro md:text-[45px] md:leading-[60px]"
            id={idTitulo}
          >
            {c.titulo}
          </h1>
          <Divisor claseLinea="bg-muac-negro/20" className="mt-[27px]" />
          <p className="mt-[27px] whitespace-pre-line font-cuerpo text-[18px] font-medium leading-[1.6] text-[#4d4d4d] md:text-[23px] md:leading-[35px]">
            {c.bajada}
          </p>

          <div className="relative mt-10 aspect-[921/535] overflow-hidden border-[3px] border-muac-verde bg-[#d9d9d9] md:mt-[56px] md:border-[5px]">
            <Image
              alt={foto?.alt || imagen.alt}
              className="object-cover"
              fill
              priority
              sizes="(min-width: 1280px) 50vw, 100vw"
              src={foto?.url ?? imagen.src}
              style={{
                objectPosition: foto
                  ? foto.focalX != null && foto.focalY != null
                    ? `${foto.focalX}% ${foto.focalY}%`
                    : 'center'
                  : imagen.posicion,
              }}
            />
          </div>
        </section>

        <FormularioConsulta
          inicio={Date.now()}
          nota={c.nota}
          placeholderMensaje={c.placeholderMensaje}
          tipo={tipo}
          titulo={c.tituloFormulario}
        />
      </div>

      {/* Franja de pasos (Figma "Group 100") */}
      <section aria-label="Cómo funciona" className="border-t border-muac-negro bg-white">
        <ol className="mx-auto grid w-full max-w-[1920px] md:grid-cols-3">
          {c.pasos.map((paso, i) => (
            <li
              className={`flex flex-col items-center px-5 py-12 text-center md:px-6 md:py-[77px] ${i > 0 ? 'border-t border-muac-negro md:border-l md:border-t-0' : ''}`}
              key={i}
            >
              <span
                aria-hidden="true"
                className="font-titulo text-[64px] font-bold leading-[60px] text-muac-negro md:text-[90px]"
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <p className="mt-5 w-full max-w-[440px] font-cuerpo text-[18px] font-medium leading-[1.5] text-[#4d4d4d] md:mt-[27px] md:text-[20px] xl:text-[23px] xl:leading-[35px]">
                {paso}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

/** Título y descripción para Google de cada página */
export async function metadatosPaginaConsulta(clave: ClavePagina): Promise<Metadata> {
  const c = await leerPagina(clave)
  const { ruta } = configuracion[clave]
  const title = c.datos.metaTitulo?.trim() || `${c.titulo} | muac`
  const description = c.datos.metaDescripcion?.trim() || textosPaginas[clave].descripcion

  return {
    title,
    description,
    alternates: { canonical: ruta },
    openGraph: mergeOpenGraph({ title, description, url: ruta }),
  }
}
