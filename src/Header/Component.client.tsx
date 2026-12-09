'use client'

import { Menu, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useEffect, useState } from 'react'

import { BotonFlecha } from '@/components/BotonFlecha'
import { Logo } from '@/components/Logo/Logo'
import { cn } from '@/utilities/ui'
import { esRutaActiva, menuPrincipal, rutas } from '@/utilities/rutas'

type Props = {
  /** URL de la tienda si el botón está activado en Ajustes del sitio; null = oculto */
  urlTienda: string | null
}

const claseBotonTienda =
  'inline-flex h-[56px] shrink-0 items-center justify-center rounded-full border border-muac-negro px-6 font-titulo text-[20px] leading-[normal] text-muac-negro transition-colors hover:bg-muac-negro/5'

export const HeaderClient: React.FC<Props> = ({ urlTienda }) => {
  const pathname = usePathname()
  const [abierto, setAbierto] = useState(false)

  // Cierra el menú móvil al cambiar de página
  useEffect(() => {
    setAbierto(false)
  }, [pathname])

  // Cierra el menú móvil con la tecla Escape
  useEffect(() => {
    if (!abierto) return
    const alPresionar = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [abierto])

  return (
    <header className="sticky top-0 z-40 bg-white">
      <div className="border-b border-muac-negro/10 bg-white backdrop-blur-[50px]">
        <div className="mx-auto flex h-[72px] w-full max-w-[1920px] items-center justify-between gap-6 px-5 md:px-10 xl:h-[100px] xl:px-[100px]">
          <Link aria-label="muac — Inicio" className="shrink-0 xl:-mt-[10px]" href={rutas.inicio}>
            <Logo className="text-[36px] xl:text-[52px]" />
          </Link>

          {/* Escritorio */}
          <div className="hidden items-center gap-4 lg:flex xl:gap-[30px]">
            <nav aria-label="Menú principal">
              <ul className="flex items-center gap-1 pt-[7px] xl:gap-5">
                {menuPrincipal.map((item) => {
                  const activo = esRutaActiva(pathname, item.href)
                  return (
                    <li key={item.href}>
                      <Link
                        aria-current={activo ? 'page' : undefined}
                        className={cn(
                          'relative inline-block px-2 pb-[11px] pt-[3px] font-titulo text-[16px] leading-[normal] whitespace-nowrap transition-colors xl:px-3 xl:text-[21px]',
                          // Línea inferior: completa en la página activa, crece desde el centro al pasar el mouse
                          'after:absolute after:inset-x-0 after:bottom-0 after:h-px after:rounded-full after:bg-muac-azul after:transition-transform after:duration-300 after:origin-center',
                          activo
                            ? 'text-muac-azul after:scale-x-100'
                            : 'text-muac-negro after:scale-x-0 hover:after:scale-x-100',
                        )}
                        href={item.href}
                      >
                        {item.etiqueta}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </nav>
            <div className="flex items-center gap-3">
              {/* Entre 1024 y 1279 px no cabe junto al menú: queda solo en escritorio y en el menú móvil */}
              {urlTienda && (
                <a className={cn(claseBotonTienda, 'hidden xl:inline-flex')} href={urlTienda} rel="noopener noreferrer" target="_blank">
                  Tienda
                </a>
              )}
              <BotonFlecha className="max-xl:h-[48px] max-xl:gap-3 max-xl:pl-5 max-xl:text-[17px]" href={rutas.profesionales}>
                Agenda tu hora
              </BotonFlecha>
            </div>
          </div>

          {/* Móvil y tablet */}
          <button
            aria-controls="menu-movil"
            aria-expanded={abierto}
            aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
            className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-muac-negro lg:hidden"
            onClick={() => setAbierto((valor) => !valor)}
            type="button"
          >
            {abierto ? <X className="size-7" /> : <Menu className="size-7" />}
          </button>
        </div>
      </div>



      {abierto && (
        <div
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-80px)] overflow-y-auto border-b border-muac-negro/10 bg-white shadow-lg lg:hidden"
          id="menu-movil"
        >
          <nav aria-label="Menú principal" className="px-5 md:px-10">
            <ul className="divide-y divide-muac-negro/10">
              {menuPrincipal.map((item) => {
                const activo = esRutaActiva(pathname, item.href)
                return (
                  <li key={item.href}>
                    <Link
                      aria-current={activo ? 'page' : undefined}
                      className={cn(
                        'block py-4 font-titulo text-[20px] leading-[normal]',
                        activo ? 'text-muac-azul' : 'text-muac-negro',
                      )}
                      href={item.href}
                    >
                      {item.etiqueta}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
          <div className="flex flex-col gap-3 px-5 pb-6 pt-2 sm:flex-row md:px-10">
            <BotonFlecha className="justify-between sm:justify-center" href={rutas.profesionales}>
              Agenda tu hora
            </BotonFlecha>
            {urlTienda && (
              <a className={claseBotonTienda} href={urlTienda} rel="noopener noreferrer" target="_blank">
                Tienda
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
