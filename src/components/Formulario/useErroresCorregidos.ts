'use client'

import type React from 'react'
import { useCallback, useEffect, useState } from 'react'

/**
 * Errores de un formulario enviado al servidor: el error de un campo desaparece apenas la persona
 * lo corrige (cambia su valor) y vuelve a validarse en el próximo envío.
 * Uso: `const { error, alCambiar } = useErroresCorregidos(estado.errores)` y `<form onChange={alCambiar}>`.
 */
export const useErroresCorregidos = <T extends Partial<Record<string, string>>>(errores: T | undefined) => {
  const [corregidos, setCorregidos] = useState<ReadonlySet<string>>(new Set())

  // Cada envío trae errores nuevos: se vuelven a mostrar todos
  useEffect(() => {
    setCorregidos(new Set())
  }, [errores])

  const alCambiar = useCallback((evento: React.FormEvent<HTMLFormElement>) => {
    const nombre = (evento.target as HTMLInputElement | null)?.name
    if (nombre) setCorregidos((actuales) => (actuales.has(nombre) ? actuales : new Set(actuales).add(nombre)))
  }, [])

  const error = useCallback(
    (campo: keyof T & string) => (corregidos.has(campo) ? undefined : errores?.[campo]),
    [corregidos, errores],
  )

  return { error, alCambiar }
}
