import clsx from 'clsx'
import React from 'react'

interface Props {
  className?: string
}

/**
 * Logo de texto "muac." (versión solo texto del Figma: Helvética Bold, #222).
 * El tamaño se controla con `className` (ej: "text-[52px]").
 */
export const Logo = ({ className }: Props) => {
  return (
    <span
      className={clsx(
        'font-titulo font-bold leading-[normal] tracking-normal text-muac-negro',
        className,
      )}
    >
      muac<span aria-hidden="true">.</span>
    </span>
  )
}
