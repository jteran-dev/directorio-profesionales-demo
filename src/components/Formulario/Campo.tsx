'use client'

import React, { useId } from 'react'

import { estiloAreaTexto, estiloCampo, estiloError } from './estilos'

type Props = {
  name: string
  placeholder: string
  type?: 'text' | 'email' | 'tel'
  /** true: cuadro de varias líneas (mensaje) */
  multilinea?: boolean
  defaultValue?: string
  error?: string
  autoComplete?: string
  inputMode?: 'text' | 'email' | 'tel'
  maxLength?: number
}

/**
 * Campo de texto blanco de los formularios del sitio. La etiqueta queda para lectores de
 * pantalla: en pantalla se ve solo el texto guía, como en el Figma.
 */
export const Campo: React.FC<Props> = ({ name, placeholder, type = 'text', multilinea, error, ...resto }) => {
  const id = useId()
  const comunes = {
    'aria-describedby': error ? `${id}-error` : undefined,
    'aria-invalid': Boolean(error),
    id,
    name,
    placeholder,
  }

  return (
    <div>
      <label className="sr-only" htmlFor={id}>
        {placeholder}
      </label>
      {multilinea ? (
        <textarea
          className={estiloAreaTexto(Boolean(error))}
          defaultValue={resto.defaultValue}
          maxLength={resto.maxLength}
          {...comunes}
        />
      ) : (
        <input className={estiloCampo(Boolean(error))} type={type} {...resto} {...comunes} />
      )}
      {error && (
        <p className={estiloError} id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}
