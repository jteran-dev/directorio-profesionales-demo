import Link from 'next/link'
import React from 'react'

import { urlDirectorio, type Filtros } from '@/utilities/filtrosDirectorio'
import { cn } from '@/utilities/ui'

type Props = {
  filtros: Filtros
  totalPaginas: number
  className?: string
}

/** Hasta 10 páginas se muestran todas (como en el Figma); con más, se resumen con "…" */
const paginasVisibles = (actual: number, total: number): (number | 'salto')[] => {
  if (total <= 10) return Array.from({ length: total }, (_, i) => i + 1)

  const paginas = new Set([1, total, actual - 1, actual, actual + 1])
  const ordenadas = [...paginas].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)

  return ordenadas.flatMap((pagina, i) =>
    i > 0 && pagina - ordenadas[i - 1]! > 1 ? (['salto', pagina] as const) : [pagina],
  )
}

const estiloTexto = 'font-cuerpo text-[22px] font-semibold leading-[23px] tracking-[1px]'

/** Paginación del directorio: "Atrás · 1 2 3 … · Siguiente". Conserva los filtros y el orden. */
export const Paginacion: React.FC<Props> = ({ filtros, totalPaginas, className }) => {
  if (totalPaginas <= 1) return null

  const actual = Math.min(filtros.pagina, totalPaginas)
  const url = (pagina: number) => urlDirectorio({ ...filtros, pagina })

  const extremo = (pagina: number, texto: string, activo: boolean) =>
    activo ? (
      <Link className={cn(estiloTexto, 'text-[#393939] transition-colors hover:text-muac-azul')} href={url(pagina)}>
        {texto}
      </Link>
    ) : (
      <span aria-disabled="true" className={cn(estiloTexto, 'text-[#393939]/35')}>
        {texto}
      </span>
    )

  return (
    <nav
      aria-label="Paginación"
      className={cn('flex items-center justify-center gap-x-8 md:gap-x-[100px]', className)}
    >
      {extremo(actual - 1, 'Atrás', actual > 1)}

      <ol className="hidden items-center gap-x-[35px] md:flex">
        {paginasVisibles(actual, totalPaginas).map((pagina, i) =>
          pagina === 'salto' ? (
            <li aria-hidden="true" className={cn(estiloTexto, 'text-[#393939]')} key={`salto-${i}`}>
              …
            </li>
          ) : (
            <li key={pagina}>
              <Link
                aria-current={pagina === actual ? 'page' : undefined}
                aria-label={`Página ${pagina}`}
                className={cn(
                  estiloTexto,
                  'transition-colors hover:text-muac-azul',
                  pagina === actual ? 'text-muac-azul' : 'text-[#393939]',
                )}
                href={url(pagina)}
              >
                {pagina}
              </Link>
            </li>
          ),
        )}
      </ol>

      {/* En celulares no caben los números: se muestra "2 de 5" */}
      <p className={cn(estiloTexto, 'text-[#393939] md:hidden')}>
        <span className="text-muac-azul">{actual}</span> de {totalPaginas}
      </p>

      {extremo(actual + 1, 'Siguiente', actual < totalPaginas)}
    </nav>
  )
}
