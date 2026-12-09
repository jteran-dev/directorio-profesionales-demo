import React from 'react'

import { cn } from '@/utilities/ui'

type Props = {
  className?: string
  /** Color de la línea fina (por defecto negro al 30%) */
  claseLinea?: string
  /** Color y largo del tramo grueso (por defecto café oscuro de 200px) */
  claseTramo?: string
}

/**
 * Línea divisoria del Figma: una línea fina a todo el ancho con un tramo grueso
 * a la izquierda (perfil de profesional, Trabaja con muac, secciones del Home).
 */
export const Divisor: React.FC<Props> = ({
  className,
  claseLinea = 'bg-muac-negro/30',
  claseTramo = 'w-[200px] bg-[#3a3532]',
}) => (
  <div aria-hidden="true" className={cn('relative h-[2px]', className)}>
    <span className={cn('absolute inset-x-0 top-1/2 h-px -translate-y-1/2', claseLinea)} />
    <span className={cn('absolute left-0 top-0 h-[2px] rounded-full', claseTramo)} />
  </div>
)
