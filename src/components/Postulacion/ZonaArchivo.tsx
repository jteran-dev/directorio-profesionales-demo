'use client'

import React, { useEffect, useId, useRef, useState } from 'react'

import { cn } from '@/utilities/ui'

import { estiloError } from '@/components/Formulario/estilos'
import { ARCHIVO_MAX_BYTES, ARCHIVO_TIPOS } from './tipos'

const tamano = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`

/** Revisa el archivo antes de enviarlo (el servidor lo vuelve a revisar) */
const validar = (archivo: File) => {
  if (!ARCHIVO_TIPOS[archivo.type]) return 'El archivo debe ser PDF, JPG o PNG.'
  if (archivo.size > ARCHIVO_MAX_BYTES) return 'El archivo pesa más de 10 MB.'
  return null
}

/** Zona "Arrastra tu portafolio o CV": se puede arrastrar el archivo o hacer clic para elegirlo. */
export const ZonaArchivo: React.FC<{
  name: string
  error?: string
  /** Cambia con cada respuesta del servidor (para reaccionar aunque el error se repita) */
  respuesta?: unknown
}> = ({ name, error: errorServidor, respuesta }) => {
  const input = useRef<HTMLInputElement>(null)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [arrastrando, setArrastrando] = useState(false)
  const id = useId()

  const elegir = (nuevo: File | null) => {
    if (!nuevo) {
      if (input.current) input.current.value = ''
      setArchivo(null)
      setError(null)
      return
    }
    const problema = validar(nuevo)
    setError(problema)
    if (problema) {
      // Un archivo inválido no se envía: se limpia el campo y se avisa
      if (input.current) input.current.value = ''
      setArchivo(null)
    } else {
      setArchivo(nuevo)
    }
  }

  const alSoltar = (evento: React.DragEvent) => {
    evento.preventDefault()
    setArrastrando(false)
    const soltado = evento.dataTransfer.files[0]
    if (!soltado || !input.current) return
    // Se pasa el archivo soltado al input para que viaje con el formulario
    const transferencia = new DataTransfer()
    transferencia.items.add(soltado)
    input.current.files = transferencia.files
    elegir(soltado)
  }

  // Si el servidor rechazó el archivo, se quita para que elija otro (el mensaje queda visible)
  useEffect(() => {
    if (!errorServidor) return
    if (input.current) input.current.value = ''
    setArchivo(null)
    setError(null)
  }, [errorServidor, respuesta])

  const mensaje = error ?? (archivo ? null : errorServidor)

  return (
    <div>
      <label
        className={cn(
          'flex min-h-[160px] cursor-pointer flex-col items-center justify-center gap-[10px] rounded-[15px] border bg-white p-5 text-center transition-colors focus-within:ring-2 focus-within:ring-muac-azul/40 hover:border-muac-negro',
          mensaje ? 'border-[#c0262d]' : 'border-muac-negro/30',
          arrastrando && 'border-dashed border-muac-azul bg-muac-azul/5',
        )}
        htmlFor={id}
        onDragLeave={() => setArrastrando(false)}
        onDragOver={(evento) => {
          evento.preventDefault()
          setArrastrando(true)
        }}
        onDrop={alSoltar}
      >
        <input
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          aria-describedby={mensaje ? `${id}-error` : undefined}
          className="sr-only"
          id={id}
          name={name}
          onChange={(evento) => elegir(evento.target.files?.[0] ?? null)}
          ref={input}
          type="file"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" aria-hidden="true" height={29.3205} src="/marca/icono-subir-archivo.svg" width={36.5} />
        {archivo ? (
          <span className="font-cuerpo text-[18px] font-medium leading-[25px] text-muac-negro md:text-[21px]">
            <span className="block max-w-[420px] truncate">{archivo.name}</span>
            <span className="text-[#6d6e70]">{tamano(archivo.size)} · Toca para cambiarlo</span>
          </span>
        ) : (
          <span className="font-cuerpo text-[18px] font-medium leading-[25px] text-[#6d6e70] md:text-[21px]">
            Arrastra tu portafolio o CV
            <br />
            (PDF, JPG o PNG · máx 10 MB)
          </span>
        )}
      </label>

      <div className="flex flex-wrap items-start justify-between gap-x-4">
        {mensaje && (
          <p className={estiloError} id={`${id}-error`} role="alert">
            {mensaje}
          </p>
        )}
        {archivo && (
          <button
            className="ml-auto mt-2 font-cuerpo text-[15px] font-medium text-muac-negro/70 underline underline-offset-2 hover:text-muac-negro md:text-[16px]"
            onClick={() => elegir(null)}
            type="button"
          >
            Quitar archivo
          </button>
        )}
      </div>
    </div>
  )
}
