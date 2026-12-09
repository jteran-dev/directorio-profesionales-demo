import Link from 'next/link'
import React from 'react'

import { rutas } from '@/utilities/rutas'
import { cn } from '@/utilities/ui'

import { estiloError } from './estilos'

type Props = {
  /** Para qué se usan los datos, ej: "para revisar mi postulación" */
  uso: string
  error?: string
  defaultChecked?: boolean
}

/** Casilla obligatoria "Acepto la Política de privacidad" de los formularios públicos */
export const CasillaPrivacidad: React.FC<Props> = ({ uso, error, defaultChecked }) => (
  <div>
    <label className="flex cursor-pointer items-start gap-4 font-cuerpo text-[16px] font-medium leading-[1.5] text-muac-negro md:text-[18px]">
      <span className="relative mt-[2px] grid size-[22px] shrink-0 place-items-center">
        <input
          aria-invalid={Boolean(error)}
          className={cn(
            'peer absolute inset-0 m-0 size-full cursor-pointer appearance-none rounded-[6px] border bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muac-azul',
            error ? 'border-[#c0262d]' : 'border-muac-negro',
          )}
          defaultChecked={defaultChecked}
          name="aceptaPrivacidad"
          type="checkbox"
          value="si"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none relative hidden size-[12px] rounded-[3px] bg-muac-negro peer-checked:block"
        />
      </span>
      <span>
        Acepto la{' '}
        <Link
          className="underline underline-offset-2 hover:text-muac-azul"
          href={rutas.politicaDePrivacidad}
          target="_blank"
        >
          Política de privacidad
        </Link>{' '}
        y el uso de mis datos {uso}.
      </span>
    </label>
    {error && <p className={estiloError}>{error}</p>}
  </div>
)
