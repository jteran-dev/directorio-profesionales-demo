import configPromise from '@payload-config'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getPayload, type Where } from 'payload'
import React, { Suspense } from 'react'

import { DirectorioProvider, ZonaResultados } from '@/components/Directorio/Contexto'
import { FiltrosActivos, FiltrosDirectorio } from '@/components/Directorio/FiltrosDirectorio'
import { OrdenarSelect } from '@/components/Directorio/OrdenarSelect'
import { Paginacion } from '@/components/Directorio/Paginacion'
import { RecordarBusqueda } from '@/components/Directorio/RecordarBusqueda'
import { TarjetaProfesional } from '@/components/Directorio/TarjetaProfesional'
import { limpiarFiltros, listasDirectorio } from '@/utilities/directorio'
import { cantidadDeFiltros, POR_PAGINA, urlDirectorio, type Filtros, type Orden } from '@/utilities/filtrosDirectorio'
import { rutas } from '@/utilities/rutas'

/** "Recomendados" muestra primero a las destacadas */
const ORDEN_EN_PAYLOAD: Record<Orden, string | string[]> = {
  recomendados: ['-destacada', 'nombre'],
  'a-z': 'nombre',
  'z-a': '-nombre',
}

/**
 * Directorio "Nuestras profesionales" (Paso 3): filtros, resultados y paginación. Lo usan
 * /profesionales y las páginas por comuna, servicio y tipo (/profesionales/vitacura/maquillaje),
 * que además muestran un título propio.
 */
export const PaginaDirectorio = async ({ solicitados, titulo }: { solicitados: Filtros; titulo?: string }) => {
  const payload = await getPayload({ config: configPromise })
  const { comunas, servicios, tipos } = await listasDirectorio()
  const { filtros, ids } = limpiarFiltros(solicitados, { comunas, servicios, tipos })
  const comuna = { ids: ids.comuna }
  const servicio = { ids: ids.servicio }
  const tipo = { ids: ids.tipo }

  // Dentro de un mismo grupo basta con que cumpla una opción; entre grupos se exigen todas
  const condiciones: Where[] = []
  if (comuna.ids.length) condiciones.push({ comunas: { in: comuna.ids } })
  if (servicio.ids.length) condiciones.push({ servicios: { in: servicio.ids } })
  if (tipo.ids.length) condiciones.push({ tipos: { in: tipo.ids } })
  if (filtros.modalidad) condiciones.push({ modalidad: { in: [filtros.modalidad] } })

  const resultado = await payload.find({
    collection: 'profesionales',
    depth: 1,
    limit: POR_PAGINA,
    page: filtros.pagina,
    sort: ORDEN_EN_PAYLOAD[filtros.orden],
    where: condiciones.length ? { and: condiciones } : undefined,
    // Sin usuario: Payload aplica la regla pública (solo activas y con membresía al día)
    overrideAccess: false,
    select: { nombre: true, slug: true, foto: true, comunas: true, tipos: true },
    populate: {
      media: { alt: true, url: true, filename: true, width: true, height: true, focalX: true, focalY: true },
      comunas: { nombre: true },
      tipos: { nombre: true },
    },
  })

  // Una página que ya no existe (ej: se borraron profesionales) lleva a la última
  if (filtros.pagina > 1 && filtros.pagina > resultado.totalPages) {
    redirect(urlDirectorio({ ...filtros, pagina: Math.max(resultado.totalPages, 1) }))
  }

  const total = resultado.totalDocs
  const hayFiltros = cantidadDeFiltros(filtros) > 0

  return (
    <div className="bg-[#fcfcfc]">
      {/* Páginas por comuna, servicio o tipo: título propio arriba de los filtros y resultados */}
      {titulo && (
        <div className="mx-auto w-full max-w-[1920px] px-5 pt-8 md:px-10 md:pt-12 xl:px-[100px] xl:pt-[70px]">
          <h1 className="font-titulo text-[30px] font-bold leading-[1.2] text-muac-negro md:text-[40px] xl:text-[45px] xl:leading-[60px]">
            {titulo}
          </h1>
        </div>
      )}
      <div
        className={`mx-auto w-full max-w-[1920px] px-5 pb-20 md:px-10 lg:flex lg:items-start lg:gap-10 xl:pb-[150px] xl:gap-[100px] xl:px-[100px] ${
          titulo ? 'pt-6 xl:pt-[40px]' : 'pt-8 md:pt-12 xl:pt-[70px]'
        }`}
      >
        {!titulo && <h1 className="sr-only">Nuestras profesionales</h1>}
        {/* Para que "Volver a resultados" del perfil regrese a esta misma búsqueda */}
        <Suspense fallback={null}>
          <RecordarBusqueda />
        </Suspense>

        <DirectorioProvider>
          <FiltrosDirectorio
            className="lg:w-[290px] lg:shrink-0 xl:w-[338px]"
            comunas={comunas}
            filtros={filtros}
            servicios={servicios}
            tipos={tipos}
            total={total}
          />

          <ZonaResultados className="mt-8 min-w-0 flex-1 scroll-mt-24 lg:mt-0" id="resultados">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 xl:min-h-[47px]">
              <p aria-live="polite" className="flex items-baseline gap-[25px] text-muac-negro">
                <strong className="font-titulo text-[25px] font-bold leading-[29px]">{total}</strong>
                <span className="font-cuerpo text-[20px] text-muac-negro/70">
                  {total === 1 ? 'profesional' : 'profesionales'}
                </span>
              </p>
              <OrdenarSelect filtros={filtros} />
            </div>
            <FiltrosActivos
              className="mt-5 lg:hidden"
              comunas={comunas}
              filtros={filtros}
              servicios={servicios}
              tipos={tipos}
            />

            {resultado.docs.length > 0 ? (
              <>
                <ul className="mt-[30px] grid gap-[30px] md:grid-cols-2 xl:mt-[50px] xl:gap-y-[50px] xl:grid-cols-3">
                  {resultado.docs.map((profesional, i) => (
                    <li className="flex" key={profesional.id}>
                      <TarjetaProfesional prioridad={i < 3} profesional={profesional} />
                    </li>
                  ))}
                </ul>
                <Paginacion
                  className="mt-[50px] xl:mt-[70px]"
                  filtros={filtros}
                  totalPaginas={resultado.totalPages}
                />
              </>
            ) : (
              <SinResultados hayFiltros={hayFiltros} />
            )}
          </ZonaResultados>
        </DirectorioProvider>
      </div>
    </div>
  )
}

const SinResultados: React.FC<{ hayFiltros: boolean }> = ({ hayFiltros }) => (
  <div className="mt-[30px] rounded-[20px] border border-dashed border-muac-negro/30 bg-white px-6 py-16 text-center xl:mt-[50px]">
    <p className="font-titulo text-[23px] font-bold leading-[1.3] text-muac-negro">
      {hayFiltros
        ? 'No encontramos profesionales con estos filtros.'
        : 'Muy pronto verás aquí a nuestras profesionales.'}
    </p>
    {hayFiltros && (
      <>
        <p className="mx-auto mt-3 max-w-[480px] font-cuerpo text-[18px] text-muac-negro/70">
          Prueba quitando alguno para ver más opciones.
        </p>
        <Link
          className="mt-6 inline-block font-cuerpo text-[17px] font-medium text-muac-negro/70 underline underline-offset-2 transition-colors hover:text-muac-negro"
          href={rutas.profesionales}
        >
          Limpiar filtros
        </Link>
      </>
    )}
  </div>
)
