import configPromise from '@payload-config'
import type { Metadata } from 'next'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import React, { cache } from 'react'

import { Divisor } from '@/components/Divisor'
import { BarraReservaMovil, BotonReserva, type EnlaceReserva } from '@/components/Perfil/BotonReserva'
import { PaginaDirectorio } from '@/components/Directorio/PaginaDirectorio'
import { textosPorDefecto } from '@/globals/Ajustes'
import {
  filtrosDeLanding,
  landingDeRuta,
  listasDirectorio,
  metadatosDirectorio,
  textosLanding,
} from '@/utilities/directorio'
import { leerFiltros, type ParametrosURL } from '@/utilities/filtrosDirectorio'
import { GaleriaPortafolio, type FotoPortafolio } from '@/components/Perfil/GaleriaPortafolio'
import { VolverAResultados } from '@/components/Perfil/VolverAResultados'
import type { Media, Profesionale } from '@/payload-types'
import { MODALIDADES } from '@/utilities/filtrosDirectorio'
import { conReservaEnLinea } from '@/utilities/membresia'
import { getServerSideURL } from '@/utilities/getURL'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { rutas, urlPerfil, urlReserva } from '@/utilities/rutas'
import { esIdReservo, reservoConfigurado } from '@/utilities/reservo'
import { recortar, unirLista } from '@/utilities/texto'

type Args = {
  params: Promise<{ slug: string }>
  searchParams: Promise<ParametrosURL>
}

// Se arma en cada visita: si se desactiva o vence la membresía, el perfil sale del sitio al tiro
export const dynamic = 'force-dynamic'

/** Busca la profesional aplicando la regla pública (activa y con membresía al día). */
const buscarProfesional = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null

  const payload = await getPayload({ config: configPromise })
  const { docs } = await payload.find({
    collection: 'profesionales',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
    pagination: false,
    overrideAccess: false,
  })
  return docs[0] ?? null
})

const nombres = (lista: (number | { nombre: string })[] | null | undefined) =>
  (lista ?? []).flatMap((item) => (typeof item === 'object' ? [item.nombre] : []))

const esMedia = (valor: number | Media | null | undefined): valor is Media =>
  typeof valor === 'object' && valor !== null && Boolean(valor.url)

/** Datos de texto que usan la página, los metadatos y el schema */
const resumen = (profesional: Profesionale) => {
  const comunas = nombres(profesional.comunas)
  const servicios = nombres(profesional.servicios)
  const tipos = nombres(profesional.tipos)
  const modalidades = MODALIDADES.filter((m) => profesional.modalidad?.includes(m.valor)).map(
    (m) => m.etiqueta,
  )
  // "Maquillaje y peinado"
  const serviciosTexto = unirLista(servicios.map((s, i) => (i === 0 ? s : s.toLowerCase())))
  return { comunas, servicios, tipos, modalidades, serviciosTexto }
}

const urlInstagram = (usuario: string) => `https://www.instagram.com/${usuario}/`

/**
 * Botón de disponibilidad (siempre hay uno):
 * - Plan Completo con ID de Reservo: reserva dentro del sitio (Paso 5); si no, su agenda de Reservo.
 * - Plan Básico, o sin Reservo: WhatsApp de muac y, si no está configurado, el correo de contacto.
 */
const enlaceDisponibilidad = (
  profesional: Profesionale,
  { whatsapp, correo }: { whatsapp?: string | null; correo: string },
): EnlaceReserva => {
  const conReserva = conReservaEnLinea(profesional.membresia?.plan)
  if (conReserva && reservoConfigurado() && esIdReservo(profesional.reservoId)) {
    return { href: urlReserva(profesional.slug), texto: 'Ver disponibilidad', interno: true }
  }
  if (conReserva && profesional.reservoUrl) return { href: profesional.reservoUrl, texto: 'Ver disponibilidad' }
  const mensaje = `Hola, quiero agendar una hora con ${profesional.nombre} (vi su perfil en muac.cl)`
  if (whatsapp) {
    return { href: `https://wa.me/${whatsapp}?text=${encodeURIComponent(mensaje)}`, texto: 'Consultar disponibilidad' }
  }
  return {
    href: `mailto:${correo}?subject=${encodeURIComponent(`Reserva con ${profesional.nombre}`)}&body=${encodeURIComponent(mensaje)}`,
    texto: 'Consultar disponibilidad',
    correo: true,
  }
}

const contenedor = 'mx-auto w-full max-w-[1920px] px-5 md:px-10 xl:px-[100px]'

const estiloBotonReserva =
  'inline-flex h-[50px] w-full shrink-0 items-center justify-center rounded-full border border-[rgba(58,53,50,0.5)] bg-muac-azul px-[20px] font-cuerpo text-[21px] font-semibold text-white transition-colors hover:bg-[#2f55e0] md:w-[292px] md:text-[23px] xl:mt-[60px]'

export default async function PerfilProfesional({ params, searchParams }: Args) {
  const { slug } = await params
  // /profesionales/Camila-R → /profesionales/camila-r
  if (slug !== slug.toLowerCase()) redirect(urlPerfil(slug.toLowerCase()))

  const profesional = await buscarProfesional(slug)

  if (!profesional) {
    // /profesionales/vitacura, /profesionales/maquillaje...: página del directorio por comuna, servicio o tipo
    const landing = await landingDeRuta(slug)
    if (landing) {
      const filtros = filtrosDeLanding(landing, leerFiltros(await searchParams))
      return <PaginaDirectorio solicitados={filtros} titulo={textosLanding(landing, await listasDirectorio()).titulo} />
    }
    // Desactivada, con membresía vencida o inexistente: no se muestra una página rota, vuelve al directorio
    redirect(rutas.profesionales)
  }

  const { nombre, instagram, descripcion } = profesional
  const ajustes = await getCachedGlobal('ajustes', 0)()
  const reserva = enlaceDisponibilidad(profesional, {
    whatsapp: ajustes?.whatsapp,
    correo: ajustes?.contacto?.email || textosPorDefecto.email,
  })
  const { comunas, servicios, tipos, modalidades } = resumen(profesional)
  const foto = esMedia(profesional.foto) ? profesional.foto : null

  const fotos: FotoPortafolio[] = (profesional.galeria ?? []).filter(esMedia).map((item, i) => ({
    id: item.id,
    url: item.url!,
    alt: item.alt || `Trabajo de ${nombre} (${i + 1})`,
    width: item.width ?? 1200,
    height: item.height ?? 1200,
  }))

  const ficha = [
    { etiqueta: 'Servicios', valores: servicios },
    { etiqueta: 'Modalidad', valores: modalidades },
    { etiqueta: 'Tipo de servicio', valores: tipos },
  ].filter((dato) => dato.valores.length > 0)

  return (
    <>
      <script
        // Datos estructurados para Google (schema.org)
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema(profesional)).replace(/</g, '\\u003c') }}
        type="application/ld+json"
      />

      <section className="relative isolate overflow-hidden bg-muac-amarillo">
        {/* Misma textura del pie de página */}
        <Image
          alt=""
          aria-hidden="true"
          className="pointer-events-none z-0 object-cover opacity-50 mix-blend-overlay"
          fill
          // Está arriba de todo: se carga de inmediato (en celulares es lo más grande de la pantalla)
          loading="eager"
          sizes="100vw"
          src="/marca/textura-pie.webp"
        />

        <div className={`${contenedor} relative z-10 pb-14 pt-8 xl:pb-[90px] xl:pt-[50px]`}>
          <VolverAResultados />

          <div className="mt-8 flex flex-col gap-8 md:flex-row md:gap-10 xl:mt-[44px] xl:gap-[50px]">
            <div className="relative size-[150px] shrink-0 overflow-hidden rounded-full border border-muac-negro bg-[#d9d9d9] md:size-[200px] xl:size-[250px]">
              {foto && (
                <Image
                  alt={foto.alt || nombre}
                  className="object-cover"
                  fill
                  priority
                  sizes="250px"
                  src={foto.url!}
                  style={
                    foto.focalX != null && foto.focalY != null
                      ? { objectPosition: `${foto.focalX}% ${foto.focalY}%` }
                      : undefined
                  }
                />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <h1 className="font-titulo text-[32px] font-bold leading-[1.15] text-muac-negro md:text-[40px] md:leading-[46px] xl:-mt-[3px]">
                    {nombre}
                  </h1>

                  {instagram && (
                    <a
                      className="group mt-5 inline-flex max-w-full items-center gap-[15px] xl:mt-[21px]"
                      href={urlInstagram(instagram)}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <span className="grid size-[50px] shrink-0 place-items-center rounded-[15px] border border-muac-negro bg-muac-rosado">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          alt=""
                          aria-hidden="true"
                          className="brightness-0 invert"
                          height={26}
                          src="/marca/icono-instagram.svg"
                          width={26}
                        />
                      </span>
                      <span className="inline-flex min-w-0 items-center gap-[10px] font-cuerpo text-[18px] font-medium text-muac-azul group-hover:underline md:text-[21px]">
                        <span className="truncate">@{instagram}</span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img alt="" aria-hidden="true" height={12} src="/marca/flecha-externa.svg" width={12} />
                      </span>
                      <span className="sr-only">Instagram (se abre en otra pestaña)</span>
                    </a>
                  )}

                  {comunas.length > 0 && (
                    <ul aria-label="Comunas donde trabaja" className="mt-6 flex flex-wrap gap-[10px] md:gap-[15px] xl:mt-[25px]">
                      {comunas.map((comuna) => (
                        <li
                          className="inline-flex h-[35px] items-center gap-[10px] rounded-full border border-[#6d6e70] px-[20px] font-cuerpo text-[18px] font-medium text-[#6d6e70] md:text-[20px]"
                          key={comuna}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img alt="" aria-hidden="true" height={21} src="/marca/icono-ubicacion.svg" width={18} />
                          {comuna}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <BotonReserva className={estiloBotonReserva} id="boton-reserva" reserva={reserva} />
              </div>

              <Divisor className="mt-8 xl:mt-[31px]" />

              {descripcion && (
                <p className="mt-8 max-w-[1128px] whitespace-pre-line font-cuerpo text-[18px] font-medium leading-[1.65] text-[#4d4d4d] md:text-[21px] md:leading-[35px] xl:mt-[36px]">
                  {descripcion}
                </p>
              )}

              {ficha.length > 0 && (
                <dl className="mt-8 flex flex-wrap gap-x-[50px] gap-y-5">
                  {ficha.map((dato) => (
                    <div key={dato.etiqueta}>
                      <dt className="font-titulo text-[16px] font-bold uppercase tracking-[0.72px] text-muac-negro md:text-[17px]">
                        {dato.etiqueta}
                      </dt>
                      <dd className="mt-2 font-cuerpo text-[18px] font-medium text-[#4d4d4d] md:text-[20px]">
                        {dato.valores.join(', ')}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Celular: el botón queda fijo abajo mientras se recorre el portafolio */}
      <BarraReservaMovil reserva={reserva} />

      {fotos.length > 0 && (
        <section aria-labelledby="titulo-portafolio" className="bg-[#fcfcfc]">
          <div className={`${contenedor} pb-20 pt-14 xl:pb-[130px] xl:pt-[113px]`}>
            <h2
              className="font-titulo text-[30px] font-bold leading-[1.25] text-muac-negro md:text-[40px] md:leading-[50px]"
              id="titulo-portafolio"
            >
              Portafolio
              {instagram && (
                <>
                  {' · '}
                  <a
                    className="transition-colors hover:text-muac-azul"
                    href={urlInstagram(instagram)}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Instagram
                  </a>
                </>
              )}
            </h2>
            <GaleriaPortafolio className="mt-8 xl:mt-[59px]" fotos={fotos} />
          </div>
        </section>
      )}
    </>
  )
}

/** Datos estructurados: la profesional (Person) con sus servicios por comuna, y la miga de pan */
const schema = (profesional: Profesionale) => {
  const base = getServerSideURL()
  const url = `${base}${urlPerfil(profesional.slug)}`
  const { comunas, servicios, tipos, serviciosTexto } = resumen(profesional)
  const foto = esMedia(profesional.foto) ? `${base}${profesional.foto.url}` : undefined

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${url}#profesional`,
        name: profesional.nombre,
        url,
        image: foto,
        description: profesional.descripcion || undefined,
        jobTitle: serviciosTexto ? `Profesional de ${serviciosTexto.toLowerCase()}` : undefined,
        knowsAbout: [...servicios, ...tipos],
        sameAs: profesional.instagram ? [urlInstagram(profesional.instagram)] : undefined,
        memberOf: { '@type': 'Organization', name: 'muac', url: base },
        makesOffer: servicios.map((servicio) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: servicio,
            areaServed: comunas.map((comuna) => ({ '@type': 'Place', name: `${comuna}, Chile` })),
          },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: base },
          { '@type': 'ListItem', position: 2, name: 'Nuestras profesionales', item: `${base}${rutas.profesionales}` },
          { '@type': 'ListItem', position: 3, name: profesional.nombre, item: url },
        ],
      },
    ],
  }
}

export async function generateMetadata({ params, searchParams }: Args): Promise<Metadata> {
  const { slug } = await params
  const profesional = await buscarProfesional(slug)
  if (!profesional) {
    const landing = await landingDeRuta(slug)
    if (landing) return metadatosDirectorio(filtrosDeLanding(landing, leerFiltros(await searchParams)))
    return { title: 'Nuestras profesionales | muac', robots: { index: false } }
  }

  const { comunas, modalidades, serviciosTexto } = resumen(profesional)
  const donde = unirLista(comunas.slice(0, 2))
  const title = `${profesional.nombre}${serviciosTexto ? ` · ${serviciosTexto}` : ''}${donde ? ` en ${donde}` : ''} | muac`
  const description = profesional.descripcion
    ? recortar(profesional.descripcion, 155)
    : recortar(
        `Agenda con ${profesional.nombre}: ${serviciosTexto.toLowerCase() || 'maquillaje y peinado'} ${unirLista(modalidades.map((m) => m.toLowerCase()))} en ${unirLista(comunas)}. Revisa su portafolio y su disponibilidad en muac.`,
        155,
      )

  const foto = esMedia(profesional.foto) ? profesional.foto : null
  const imagen = foto?.sizes?.og?.url || foto?.url

  return {
    title,
    description,
    alternates: { canonical: urlPerfil(profesional.slug) },
    openGraph: mergeOpenGraph({
      type: 'profile',
      title,
      description,
      url: urlPerfil(profesional.slug),
      images: imagen ? [{ url: imagen, alt: foto?.alt || profesional.nombre }] : undefined,
    }),
  }
}
