import configPromise from '@payload-config'
import type { Metadata } from 'next'
import Image from 'next/image'
import { getPayload } from 'payload'
import React from 'react'

import { Divisor } from '@/components/Divisor'
import { fotoPanel } from '@/components/Inicio/contenido'
import { FormularioPostulacion } from '@/components/Postulacion/FormularioPostulacion'
import { textosTrabaja } from '@/globals/TrabajaConNosotros'
import type { TrabajaConNosotros as DatosTrabaja } from '@/payload-types'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { rutas } from '@/utilities/rutas'

// Se arma en cada visita: las listas del formulario están al día y la hora de inicio (antispam) es real
export const dynamic = 'force-dynamic'

/** Íconos de los beneficios del Figma ("Frame 140"). Los dos primeros van sobre un cuadro negro. */
const iconos = [
  { icono: { src: '/marca/icono-agenda.svg', ancho: 37.9487, alto: 41.9999 }, conFondo: true },
  { icono: { src: '/marca/icono-clientas.svg', ancho: 39.234, alto: 34.1619 }, conFondo: true },
  { icono: { src: '/marca/icono-portafolio.svg', ancho: 85, alto: 85 }, conFondo: false },
]

/** Textos y foto desde el panel (Trabaja con nosotros); un campo vacío usa el diseño */
const leerContenido = async () => {
  const datos: Partial<DatosTrabaja> = await getCachedGlobal('trabaja-con-nosotros', 1)()
  const t = textosTrabaja
  const texto = (valor: string | null | undefined, porDefecto: string) => valor?.trim() || porDefecto
  const beneficios = [datos.beneficio1, datos.beneficio2, datos.beneficio3]

  return {
    titulo: texto(datos.titulo, t.titulo),
    bajada: texto(datos.bajada, t.bajada),
    beneficios: iconos.map((icono, i) => ({ ...icono, texto: texto(beneficios[i], t.beneficios[i]) })),
    foto: fotoPanel(datos.imagen),
    formulario: {
      titulo: texto(datos.tituloFormulario, t.tituloFormulario),
      textoBoton: texto(datos.textoBoton, t.textoBoton),
      tituloGracias: texto(datos.tituloGracias, t.tituloGracias),
      textoGracias: texto(datos.textoGracias, t.textoGracias),
    },
    google: {
      titulo: texto(datos.metaTitulo, t.google.titulo),
      descripcion: texto(datos.metaDescripcion, t.google.descripcion),
    },
  }
}

export default async function TrabajaConNosotros() {
  const payload = await getPayload({ config: configPromise })
  const [c, servicios, comunas] = await Promise.all([
    leerContenido(),
    ...(['servicios', 'comunas'] as const).map((coleccion) =>
      payload
        .find({ collection: coleccion, depth: 0, pagination: false, sort: '_order' })
        .then(({ docs }) => docs.map(({ id, nombre }) => ({ id, nombre }))),
    ),
  ])

  return (
    <div className="bg-[#fcfcfc]">
      <div className="mx-auto grid w-full max-w-[1920px] items-start gap-12 px-5 pb-20 pt-10 md:px-10 md:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-10 xl:grid-cols-[minmax(0,921fr)_minmax(0,699fr)] xl:pb-[162px] xl:pt-[100px] xl:gap-[100px] xl:px-[100px]">
        <section aria-labelledby="titulo-trabaja">
          <h1
            className="font-titulo text-[34px] font-bold leading-[1.2] text-muac-negro md:text-[45px] md:leading-[60px]"
            id="titulo-trabaja"
          >
            {c.titulo}
          </h1>
          <Divisor claseLinea="bg-muac-negro/20" className="mt-[27px]" />
          <p className="mt-[27px] whitespace-pre-line font-cuerpo text-[18px] font-medium leading-[1.6] text-[#4d4d4d] md:text-[23px] md:leading-[35px]">
            {c.bajada}
          </p>

          <ul className="mt-10 md:mt-[50px]">
            {c.beneficios.map((beneficio, i) => (
              <li
                className={`flex items-center gap-5 md:gap-[30px] ${i > 0 ? 'mt-[25px] border-t border-muac-negro/20 pt-[25px]' : ''}`}
                key={i}
              >
                <span
                  className={`grid size-[85px] shrink-0 place-items-center ${beneficio.conFondo ? 'rounded-[20px] bg-muac-negro' : ''}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt=""
                    aria-hidden="true"
                    height={beneficio.icono.alto}
                    src={beneficio.icono.src}
                    width={beneficio.icono.ancho}
                  />
                </span>
                <span className="font-titulo text-[19px] font-bold leading-[1.35] text-muac-negro md:text-[23px] md:leading-[35px]">
                  {beneficio.texto}
                </span>
              </li>
            ))}
          </ul>

          <div className="relative mt-12 aspect-[921/369] overflow-hidden border-[3px] border-muac-verde bg-[#d9d9d9] md:mt-[95px] md:border-[5px]">
            {c.foto ? (
              <Image
                alt={c.foto.alt}
                className="object-cover"
                fill
                sizes="(min-width: 1280px) 50vw, 100vw"
                src={c.foto.url}
                style={c.foto.posicion ? { objectPosition: c.foto.posicion } : undefined}
              />
            ) : (
              // Foto del diseño con el recorte del Figma ("Group 93"): la foto es más grande que el marco
              <Image
                alt="Maquilladora preparando a una clienta antes de un evento"
                className="absolute max-w-none"
                height={967}
                sizes="(min-width: 1280px) 70vw, 140vw"
                src="/marca/trabaja-con-muac.webp"
                style={{ width: '138.44%', height: 'auto', left: '-27.58%', top: '-47.7%' }}
                width={1627}
              />
            )}
          </div>
        </section>

        <FormularioPostulacion
          comunas={comunas}
          inicio={Date.now()}
          servicios={servicios}
          textos={c.formulario}
        />
      </div>
    </div>
  )
}

/** Título y descripción para Google (Trabaja con nosotros → Google en el panel) */
export async function generateMetadata(): Promise<Metadata> {
  const { google } = await leerContenido()
  return {
    title: google.titulo,
    description: google.descripcion,
    alternates: { canonical: rutas.trabajaConNosotros },
    openGraph: mergeOpenGraph({
      title: google.titulo,
      description: google.descripcion,
      url: rutas.trabajaConNosotros,
    }),
  }
}
