import React from 'react'

/**
 * Lugar para los "providers" de React que necesite el sitio (contextos globales).
 * Por ahora no hay ninguno: se quitó el selector de tema claro/oscuro de la plantilla
 * porque el diseño de muac es solo claro.
 */
export const Providers: React.FC<{
  children: React.ReactNode
}> = ({ children }) => {
  return <>{children}</>
}
