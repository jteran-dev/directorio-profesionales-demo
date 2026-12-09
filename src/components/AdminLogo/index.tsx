import React from 'react'

/** Logo de muac en la pantalla de inicio de sesión del panel (reemplaza al de Payload). */
export const Logo: React.FC = () => (
  <span style={{ fontSize: 56, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1 }}>
    muac.
  </span>
)

/** Ícono pequeño de muac en la barra lateral del panel. */
export const Icono: React.FC = () => (
  <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1 }}>
    m.
  </span>
)
