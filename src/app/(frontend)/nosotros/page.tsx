import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { BotonFlecha } from '@/components/BotonFlecha'
import { Divisor } from '@/components/Divisor'
import { CarruselEquipo, type Integrante } from '@/components/Nosotros/CarruselEquipo'
import { textosNosotros } from '@/globals/Nosotros'
import type { Media } from '@/payload-types'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { rutas } from '@/utilities/rutas'
import { recortar } from '@/utilities/texto'

const contenedor = 'mx-auto w-full max-w-[1920px] px-5 md:px-10 xl:px-[100px]'

const esMedia = (valor: unknown): valor is Media =>
  typeof valor === 'object' && valor !== null && Boolean((valor as Media).url)

/** Punto de enfoque de la foto elegido en el panel (para que el recorte no corte la cara) */
const posicion = (media: Media) =>
  media.focalX != null && media.focalY != null ? `${media.focalX}% ${media.focalY}%` : undefined

const leerContenido = async () => {
  const datos = await getCachedGlobal('nosotros', 1)()
  // Un campo vacío usa el texto del diseño
  const texto = <K extends keyof typeof textosNosotros>(clave: K) =>
    (datos[clave as keyof typeof datos] as string | null | undefined)?.trim() || textosNosotros[clave]

  return {
    datos,
    titulo: texto('titulo'),
    tituloHistoria: texto('tituloHistoria'),
    parrafos: texto('historia')
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean),
    textoBoton: texto('textoBoton'),
    enlaceBoton: texto('enlaceBoton'),
    tituloEquipo: texto('tituloEquipo'),
    llamado: texto('llamado'),
    textoBotonLlamado: texto('textoBotonLlamado'),
  }
}

export default async function QuienesSomos() {
  const c = await leerContenido()
  const portada = esMedia(c.datos.imagenPortada) ? c.datos.imagenPortada : null
  const fotoHistoria = esMedia(c.datos.imagenHistoria) ? c.datos.imagenHistoria : null

  const integrantes: Integrante[] = (c.datos.equipo ?? []).flatMap((item, i) =>
    esMedia(item.foto)
      ? [
          {
            id: item.id ?? String(i),
            nombre: item.nombre,
            cargo: item.cargo,
            foto: { url: item.foto.url!, alt: item.foto.alt || item.nombre, posicion: posicion(item.foto) },
          },
        ]
      : [],
  )

  const enlaceExterno = c.enlaceBoton.startsWith('https://')

  return (
    <div className="bg-[#fcfcfc]">
      {/* Portada (Figma "Group 92") */}
      <section className="relative isolate flex h-[200px] items-center overflow-hidden bg-muac-negro md:h-[300px]">
        <Image
          alt=""
          aria-hidden="true"
          className="-z-10 object-cover"
          fill
          priority
          sizes="100vw"
          src={portada?.url ?? '/marca/nosotros-portada.webp'}
          style={{ objectPosition: portada ? (posicion(portada) ?? 'center') : '50% 25.7%' }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(-55.83deg,rgba(255,255,255,0)_27.146%,rgba(145,145,145,0.25)_50.967%,rgba(35,35,35,0.4)_69.752%)]"
        />
        <div className={contenedor}>
          <h1 className="font-titulo text-[40px] font-bold leading-[1.2] text-white md:text-[55px] md:leading-[60px]">
            {c.titulo}
          </h1>
        </div>
      </section>

      {/* Historia */}
      <section
        className={`${contenedor} grid gap-10 pt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start xl:grid-cols-[minmax(0,699fr)_minmax(0,971fr)] xl:items-stretch xl:gap-[50px] xl:pt-[100px]`}
      >
        <div className="relative aspect-[699/616] overflow-hidden border-[3px] border-muac-verde bg-[#d9d9d9] md:border-[5px]">
          <Image
            alt={fotoHistoria?.alt || 'Maquilladora preparando a una novia junto a su madre'}
            className="object-cover"
            fill
            sizes="(min-width: 1280px) 40vw, 100vw"
            src={fotoHistoria?.url ?? '/marca/nosotros-historia.webp'}
            style={{ objectPosition: fotoHistoria ? (posicion(fotoHistoria) ?? 'center') : '50% 43.6%' }}
          />
        </div>

        <div className="xl:pt-[70px]">
          <h2 className="font-titulo text-[32px] font-bold leading-[1.25] text-muac-negro md:text-[45px] md:leading-[60px]">
            {c.tituloHistoria}
          </h2>
          <Divisor claseLinea="bg-muac-negro/20" className="mt-[27px]" />
          <div className="mt-[27px] space-y-[25px] font-cuerpo text-[18px] font-medium leading-[1.6] text-[#4d4d4d] md:text-[23px] md:leading-[35px]">
            {c.parrafos.map((parrafo, i) => (
              <p key={i}>{parrafo}</p>
            ))}
          </div>
          {c.textoBoton && (
            <Link
              className="mt-10 inline-flex min-h-[50px] min-w-[241px] max-w-full items-center justify-center rounded-full border border-[rgba(58,53,50,0.5)] bg-muac-azul px-[30px] py-2 text-center font-cuerpo text-[19px] font-semibold leading-[1.3] text-white transition-colors hover:bg-[#2f55e0] md:h-[50px] md:py-0 md:text-[23px]"
              href={c.enlaceBoton}
              {...(enlaceExterno ? { rel: 'noopener noreferrer', target: '_blank' } : {})}
            >
              {c.textoBoton}
            </Link>
          )}
        </div>
      </section>

      {integrantes.length > 0 && <CarruselEquipo integrantes={integrantes} titulo={c.tituloEquipo} />}

      {/* Franja final (Figma "Group 99") */}
      <section className="mt-20 bg-muac-negro xl:mt-[150px]">
        <div
          className={`${contenedor} flex flex-col items-start gap-6 py-10 md:flex-row md:items-center md:justify-between xl:h-[170px] xl:py-0`}
        >
          <p className="font-titulo text-[26px] font-bold leading-[1.3] text-white md:text-[35px] md:leading-[60px]">
            {c.llamado}
          </p>
          <BotonFlecha href={rutas.profesionales} variante="vidrioPoppins">
            {c.textoBotonLlamado}
          </BotonFlecha>
        </div>
      </section>
    </div>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  const c = await leerContenido()
  const title = c.datos.metaTitulo?.trim() || 'Quiénes somos | muac'
  const description = c.datos.metaDescripcion?.trim() || recortar(c.parrafos[0] ?? '', 155)

  return {
    title,
    description,
    alternates: { canonical: rutas.nosotros },
    openGraph: mergeOpenGraph({ title, description, url: rutas.nosotros }),
  }
}
